import 'reflect-metadata';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { createApi } from '../../api/server.js';
import { verifyBrowser } from './verify-browser.js';

const app=await NestFactory.create(AppModule,{logger:false,abortOnError:false});
const frontend=fileURLToPath(new URL('../../frontend/',import.meta.url));
const cli=createRequire(import.meta.url).resolve('next/dist/bin/next',{paths:[frontend]});
const socket=net.createServer();
await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
const port=socket.address().port;
await new Promise(resolve=>socket.close(resolve));
const web='http://127.0.0.1:'+port;
let child, localApi, closed=false;
let logs='';
const read=async(path,locale='ko')=>{
  const res=await fetch(web+path,{headers:{cookie:'nori_locale='+locale},signal:AbortSignal.timeout(8000)});
  return {status:res.status,body:await res.text()};
};
async function startWeb(env) {
  logs='';
  child=spawn(process.execPath,[cli,'start','--hostname','127.0.0.1','--port',String(port)],{
    cwd:frontend,env:{...process.env,...env},
    stdio:['ignore','pipe','pipe'],
  });
  child.stdout.on('data',x=>{logs=(logs+x).slice(-4000)});
  child.stderr.on('data',x=>{logs=(logs+x).slice(-4000)});
  for(let i=0;i<50;i++){
    if(child.exitCode!==null) throw new Error('Next process exited');
    try { const home=await read('/'); if(home.status===200)return; } catch {}
    await new Promise(resolve=>setTimeout(resolve,200));
  }
  throw new Error('Next server not ready: '+logs);
}
async function stopWeb() {
  if(!child||child.exitCode!==null||child.signalCode!==null)return;
  const exited=once(child,'exit');
  child.kill('SIGTERM');
  const timer=setTimeout(()=>child.kill('SIGKILL'),3000);
  try {await exited;} finally {clearTimeout(timer);}
}
try {
  await app.listen(0,'127.0.0.1');
  await startWeb({NORI_CATALOG_MODE:'team-preview',NORI_TEAM_GRAPHQL_URL:(await app.getUrl())+'/api/graphql'});
  if(process.argv.includes('--serve')){
    console.log('Nori local GraphQL preview (synthetic records): '+web+' / Ctrl+C to stop');
    await Promise.race([once(process,'SIGINT'),once(process,'SIGTERM'),once(child,'exit')]);
    process.exitCode=0;
  } else {
  // Preserve the browser origin and safe search path on locale changes.
  for(const [referer,expected] of [[web+'/explore?region=Ulsan&q=Pipeline','/explore?region=Ulsan&q=Pipeline'],
    [web+'//example.invalid','/'],['https://example.invalid/explore','/']]){
    const localized=await fetch(web+'/language?lang=en',{redirect:'manual',headers:{referer}});
    assert.equal(localized.status,303);assert.equal(localized.headers.get('location'),expected);
    assert.match(localized.headers.get('set-cookie'),/nori_locale=en/);
  }
  if(process.env.NORI_VERIFY_BROWSER==='yes')await verifyBrowser(web);
  let page=await read('/explore?region=Seoul');
  assert.equal(page.status,200);
  assert.match(page.body,/예시 진행/);
  assert.doesNotMatch(page.body,/예시 비공개|예시 번역대기|예시 종료|예시 등불 축제/);
  page=await read('/explore?region=Busan','en');
  assert.match(page.body,/Synthetic upcoming/);
  assert.doesNotMatch(page.body,/Synthetic ongoing/);
  page=await read('/explore?type=place','en');
  assert.match(page.body,/Synthetic place/);
  assert.match(page.body,/\/explore\/preview-place/);
  page=await read('/explore?q=not-found','en');
  assert.match(page.body,/No matching records/);
  page=await read('/explore?from=2027-02-30','en');
  assert.match(page.body,/Team preview unavailable/);
  page=await read('/explore/preview-ongoing','en');
  assert.equal(page.status,200);
  assert.match(page.body,/Synthetic source description/);
  assert.match(page.body,/Type3/);
  assert.doesNotMatch(page.body,/src="https:\/\/example\.test\/image.jpg"/);
  page=await read('/explore/preview-place','ko');
  assert.match(page.body,/예시 장소/);
  for(const id of ['preview-private','preview-pending','missing']){
    page=await read('/explore/'+id,'en');assert.equal(page.status,404,id);
  }
  // Source-derived data approved through the PostgreSQL operator pipeline (not seeded public fixtures).
  page=await read('/explore?region=Ulsan&q=Pipeline','en');
  assert.match(page.body,/Synthetic Pipeline Festival Revised/);
  page=await read('/explore/tour-81001','ko');
  assert.equal(page.status,200);assert.match(page.body,/합성 연동 축제 수정/);
  assert.doesNotMatch(page.body,/example\.invalid\/source\.jpg/);
  page=await read('/explore?type=place&region=Busan&q=Pipeline','en');
  assert.match(page.body,/Synthetic Pipeline Place/);
  page=await read('/explore/tour-81003','en');
  assert.equal(page.status,404);
  console.log('PASS: ingested approved TourAPI fixtures rendered in Korean/English and pending detail hidden');
  page=await read('/explore?region=Gyeonggi','en');
  const next=page.body.match(/href="([^"]*cursor=[^"]+)"/);
  assert.ok(next,'No next cursor link');
  const nextPath=next[1].replaceAll('&amp;','&');
  assert.match(nextPath,/region=Gyeonggi/);
  page=await read(nextPath,'en');
  assert.match(page.body,/Pagination fixture 13/);
  assert.match(page.body,/First page/);
  page=await read('/plan?from=2027-01-01&to=2027-01-02','en');
  assert.match(page.body,/Itinerary is not connected to the team catalog yet/);
  await app.close();closed=true;
  page=await read('/explore','en');
  assert.match(page.body,/Team preview unavailable/);
  assert.doesNotMatch(page.body,/Sample Lantern Festival|Synthetic ongoing/);
  await stopWeb();
  localApi=createApi();
  await new Promise(resolve=>localApi.listen(0,'127.0.0.1',resolve));
  await startWeb({NORI_CATALOG_MODE:'local',NORI_API_BASE_URL:'http://127.0.0.1:'+localApi.address().port});
  page=await read('/explore','en');
  assert.match(page.body,/Sample Lantern Festival/);
  assert.doesNotMatch(page.body,/Synthetic ongoing/);
  page=await read('/explore/demo-1','en');
  assert.equal(page.status,200);
  assert.match(page.body,/Sample Lantern Festival/);
  console.log('PASS: legacy REST list and detail SSR preserved');
  console.log('PASS: real Next.js SSR → NestJS GraphQL → Prisma → disposable PostgreSQL; Korean/English, filters, place/event, cursor, missing/private, rights, no sample fallback');
  }
} catch(error) {
  console.error(logs);throw error;
} finally {
  await stopWeb();
  if(localApi)await new Promise(resolve=>localApi.close(resolve));
  if(!closed)await app.close();
}
