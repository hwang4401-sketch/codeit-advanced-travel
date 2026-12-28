// Optional independent Chrome check. Uses a temporary profile; does not reuse a signed-in browser.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp,readFile,rm,mkdir,writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function poll(fn,label,ms=10000) {
  const until=Date.now()+ms;
  while(Date.now()<until){try{const result=await fn();if(result)return result}catch{}await sleep(100)}
  throw new Error('Browser check timeout: '+label);
}
export async function verifyBrowser(web) {
  const bin=process.env.NORI_BROWSER_BIN;
  if(!bin)throw new Error('NORI_BROWSER_BIN is required for optional browser checks');
  const screenshotDir=process.env.NORI_QA_SCREENSHOT_DIR;
  if(screenshotDir)await mkdir(screenshotDir,{recursive:true});
  const profile=await mkdtemp(join(tmpdir(),'nori-headless-'));
  const chrome=spawn(bin,['--headless=new','--disable-background-networking','--disable-component-update',
    '--disable-default-apps','--disable-sync','--no-first-run','--no-default-browser-check','--disable-domain-reliability',
    '--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1',
    '--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
  let ws,seq=0,expectedWidth=1280;const pending=new Map(),errors=[],external=[],overflows=[];
  const send=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(new Error('CDP timeout: '+method))},8000);
    pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));
  });
  try{
    const port=await poll(async()=>Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]),'Chrome port');
    const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    const target=targets.find(t=>t.type==='page');assert.ok(target?.webSocketDebuggerUrl);
    ws=new WebSocket(target.webSocketDebuggerUrl);await once(ws,'open');
    ws.addEventListener('message',event=>{
      const message=JSON.parse(event.data);
      if(message.id){const item=pending.get(message.id);if(item){clearTimeout(item.timer);pending.delete(message.id);message.error?item.reject(Error(message.error.message)):item.resolve(message.result)}}
      else if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.text);
      else if(message.method==='Fetch.requestPaused'){
        const {requestId,request}=message.params;
        const allow=request.url.startsWith(web+'/')||request.url.startsWith('data:')||request.url==='about:blank';
        if(!allow)external.push(request.url);
        send(allow?'Fetch.continueRequest':'Fetch.failRequest',allow?{requestId}:{requestId,errorReason:'BlockedByClient'}).catch(()=>{});
      }
    });
    await send('Page.enable');await send('Runtime.enable');
    await send('Fetch.enable',{patterns:[{urlPattern:'*'}]});
    const expr=async expression=>{
      const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(result.exceptionDetails)throw Error(result.exceptionDetails.text);
      return result.result.value;
    };
    const viewport=async(width,height)=>{expectedWidth=width;await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});};
    const ready=async(path,lang)=>poll(async()=>await expr('document.readyState==="complete" && document.querySelector("main")!==null && location.pathname==='+JSON.stringify(path)+(lang?' && document.documentElement.lang==='+JSON.stringify(lang):'')),path);
    const go=async(path,lang)=>{
      const nav=await send('Page.navigate',{url:web+path});
      if(nav.errorText)throw Error('Browser navigation failed: '+nav.errorText);
      try{await ready(path.split('?')[0],lang)}catch(error){console.error(await expr('({href:location.href,lang:document.documentElement.lang,ready:document.readyState,title:document.title,text:document.body?.innerText?.slice(0,150)})'),external,errors);throw error;}
      await poll(()=>expr('document.fonts.status==="loaded"'),'fonts');
    };
    const click=async selector=>{
      assert.equal(await expr('(()=>{const a=document.querySelector('+JSON.stringify(selector)+');if(!a)return false;a.click();return true})()'),true,'Missing '+selector);
    };
    const key=async(key,code,windowsVirtualKeyCode)=>{
      for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode});
    };
    const checkWidth=async(label)=>{
      const sizes=await expr('({viewport:innerWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth})');
      if(sizes.scroll>expectedWidth+1||sizes.body>expectedWidth+1||sizes.viewport>expectedWidth+1)overflows.push({label,expectedWidth,...sizes});
    };
    const snap=async name=>{
      if(screenshotDir){const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(join(screenshotDir,name+'.png'),Buffer.from(data,'base64'));}
    };
    await viewport(1280,900);await go('/','ko');await checkWidth('desktop home');await snap('desktop-home-ko');
    await key('Tab','Tab',9);
    assert.equal(await expr('document.activeElement.getAttribute("href")'),'#main-content','First Tab must reach skip link');
    await key('Enter','Enter',13);
    await poll(()=>expr('document.activeElement.id==="main-content"'),'skip to main');
    // New navigation clears previous focus/hash, then measure narrow layout.
    await viewport(360,800);await go('/','ko');await checkWidth('mobile home ko');await snap('mobile-home-ko');
    await go('/explore?region=Ulsan&q=Pipeline','ko');await checkWidth('mobile event list ko');await snap('mobile-events-ko');
    assert.ok(await expr('document.body.innerText.includes("합성 연동 축제 수정")'));
    await click('a[href="/language?lang=en"]');try{await ready('/explore','en')}catch(error){console.error(await expr('({href:location.href,lang:document.documentElement.lang,text:document.body?.innerText?.slice(0,150)})'),external);throw error;}
    assert.ok(await expr('location.search.includes("region=Ulsan") && location.search.includes("q=Pipeline")'));
    assert.ok(await expr('document.body.innerText.includes("Synthetic Pipeline Festival Revised")'));
    await checkWidth('mobile event list en');await snap('mobile-events-en');
    await click('nav[aria-label="Catalog category"] a[href*="type=place"]');await ready('/explore','en');
    await poll(()=>expr('document.querySelector("input[name=type]").value==="place"'),'places tab');
    await expr('document.querySelector("select[name=region]").value="Busan";document.querySelector("form[role=search]").requestSubmit()');
    await poll(()=>expr('location.search.includes("region=Busan") && document.body.innerText.includes("Synthetic Pipeline Place")'),'place filter');
    await checkWidth('mobile place list en');
    await click('a[href="/explore/tour-81002"]');await ready('/explore/tour-81002','en');
    assert.ok(await expr('document.querySelector("h1").textContent.includes("Synthetic Pipeline Place")'));
    await checkWidth('mobile detail en');await snap('mobile-detail-en');
    await go('/plan','en');assert.ok(await expr('document.body.innerText.includes("Itinerary is not connected to the team catalog yet")'));
    await checkWidth('mobile plan en');
    await viewport(320,760);await go('/explore?region=Ulsan&q=Pipeline','en');await checkWidth('320px event list en');
    await viewport(768,900);await go('/','en');await checkWidth('tablet home en');
    await viewport(1280,900);await go('/explore?region=Ulsan&q=Pipeline','en');await checkWidth('desktop event list en');await snap('desktop-events-en');
    assert.deepEqual(overflows,[],'Horizontal overflow');
    assert.deepEqual(external,[],'External page requests');assert.deepEqual(errors,[],'Browser JavaScript exceptions');
    console.log('PASS: real headless Chrome desktop/mobile viewport, keyboard skip, language/filter/detail/plan navigation; zero page external requests or JS exceptions');
  }finally{
    ws?.close();for(const {timer,reject} of pending.values()){clearTimeout(timer);reject(Error('Chrome closed'))}
    if(chrome.exitCode===null&&chrome.signalCode===null){const exited=once(chrome,'exit');chrome.kill('SIGTERM');const timer=setTimeout(()=>chrome.kill('SIGKILL'),2500);try{await exited}finally{clearTimeout(timer)}}
    await rm(profile,{recursive:true,force:true});
  }
}
