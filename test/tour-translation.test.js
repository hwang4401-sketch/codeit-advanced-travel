import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openCatalog} from '../apps/api/repository.js';
import {normalizeTourItem} from '../apps/api/tour-adapter.js';
import {createApi} from '../apps/api/server.js';

const fixture = normalizeTourItem({contentid:'9001',contenttypeid:'15',title:'가상 축제',addr1:'서울특별시',modifiedtime:'20261220100000',eventstartdate:'20261221',eventenddate:'20261231',firstimage:'https://example.invalid/test.jpg'});
function draft(repo,titleEn='Fictional Festival'){
 return repo.saveTranslation(fixture.sourceId,{titleEn,expectedSourceRevision:repo.translationSource(fixture.sourceId).sourceRevision});
}
test('drafts require current source and explicit review; edits revoke eligibility',()=>{
 const repo=openCatalog();
 try{
  repo.upsertSource([fixture]);
  assert.deepEqual(repo.reviewedTourAll(),[]);
  assert.throws(()=>repo.saveTranslation(fixture.sourceId,{titleEn:'Fictional Festival',expectedSourceRevision:'stale'}),/Source changed/);
  assert.throws(()=>draft(repo,'가상 축제'),/Latin/);
  assert.throws(()=>draft(repo,' '),/non-empty/);
  const d1=draft(repo);assert.deepEqual(repo.reviewedTourAll(),[]);
  const d2=draft(repo,'Example Festival');assert.throws(()=>repo.approveTranslation(fixture.sourceId,d1.reviewToken),/review again/);
  repo.approveTranslation(fixture.sourceId,d2.reviewToken);
  const [item]=repo.reviewedTourAll();
  assert.equal(item.title,'Example Festival');assert.equal(item.titleKo,'가상 축제');
  assert.equal(item.image,null);assert.equal(item.description,'');
  repo.upsertSource([fixture]);assert.equal(repo.reviewedTourAll().length,1);
  draft(repo,'Another Festival');assert.deepEqual(repo.reviewedTourAll(),[]);
 }finally{repo.close()}
});
test('same timestamp source edits invalidate both approved and draft translations',()=>{
 const repo=openCatalog();
 try{
  repo.upsertSource([fixture]);const d1=draft(repo);
  repo.approveTranslation(fixture.sourceId,d1.reviewToken);
  repo.upsertSource([{...fixture,titleKo:'수정 가상 축제'}]);
  assert.equal(repo.sourceAll()[0].translationStatus,'pending');
  assert.deepEqual(repo.reviewedTourAll(),[]);
  assert.throws(()=>repo.approveTranslation(fixture.sourceId,d1.reviewToken),/Source changed|source changed/);
  const d2=draft(repo);
  repo.upsertSource([{...fixture,titleKo:'다시 수정한 축제'}]);
  assert.throws(()=>repo.approveTranslation(fixture.sourceId,d2.reviewToken),/source changed/);
  assert.deepEqual(repo.reviewedTourAll(),[]);
 }finally{repo.close()}
});
async function runApi(options,fn){
 const server=createApi(options);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{await fn('http://127.0.0.1:'+server.address().port)}finally{await new Promise(r=>server.close(r))}
}
test('reviewed data is opt-in and Korean/English list and detail never serve pending source',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'nori-review-')),path=join(dir,'test.db');
 try{
  let repo=openCatalog(path);
  try{repo.upsertSource([fixture]);draft(repo)}finally{repo.close()}
  const endpoint='/catalog/tour-'+fixture.sourceId;
  await runApi({catalogPath:path,includeReviewedTour:true},async base=>{
   assert.equal((await fetch(base+endpoint)).status,404);
  });
  repo=openCatalog(path);
  try{const d=draft(repo);repo.approveTranslation(fixture.sourceId,d.reviewToken)}finally{repo.close()}
  await runApi({catalogPath:path},async base=>assert.equal((await fetch(base+endpoint)).status,404));
  await runApi({catalogPath:path,includeReviewedTour:true},async base=>{
   assert.equal((await fetch(base+'/catalog/demo-1')).status,404);
   for(const [lang,title] of [['ko','가상 축제'],['en','Fictional Festival']]){
    const item=await(await fetch(base+endpoint+'?lang='+lang)).json();assert.equal(item.title,title);
    const data=await(await fetch(base+'/catalog?q='+encodeURIComponent(title)+'&lang='+lang)).json();
    assert.equal(data.total,1);assert.equal(data.items[0].title,title);assert.equal(data.items[0].titleKo,undefined);
   }
  });
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('local operator CLI supports explicit review on a disposable existing database',()=>{
 const dir=mkdtempSync(join(tmpdir(),'nori-cli-review-'));
 const script=fileURLToPath(new URL('../scripts/review-tour.js',import.meta.url));
 const call=(...args)=>spawnSync(process.execPath,[script,...args],{cwd:dir,encoding:'utf8'});
 function output(...args){const r=call(...args);assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout)}
 try{
  assert.equal(call('list').status,1);
  mkdirSync(join(dir,'.cache'));
  const repo=openCatalog(join(dir,'.cache','nori.db'));
  try{repo.upsertSource([fixture])}finally{repo.close()}
  const source=output('show',fixture.sourceId);
  const result=output('draft',fixture.sourceId,source.sourceRevision,'Fictional Festival');
  assert.equal(output('list')[0].translationStatus,'pending');
  assert.equal(output('show',fixture.sourceId).draft.titleEn,'Fictional Festival');
  assert.equal(output('show',fixture.sourceId).draft.reviewToken,result.reviewToken);
  assert.equal(call('approve',fixture.sourceId,'wrong-token').status,1);
  output('approve',fixture.sourceId,result.reviewToken);
  assert.equal(output('list')[0].translationStatus,'translated');
 }finally{rmSync(dir,{recursive:true,force:true})}
});
