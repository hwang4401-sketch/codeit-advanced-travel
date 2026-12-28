import {test} from 'node:test';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createTourClient} from '../apps/api/tour-client.js';
import {collectPreview} from '../apps/api/tour-import.js';
import {normalizeTourItem} from '../apps/api/tour-adapter.js';
import {openCatalog} from '../apps/api/repository.js';
const item={contentid:'123',contenttypeid:'15',title:'테스트축제',addr1:'서울특별시 종로구',modifiedtime:'20261220101010',eventstartdate:'20261221',eventenddate:'20261231'};
const response=rows=>({ok:true,status:200,json:async()=>({response:{header:{resultCode:'0000'},body:{items:{item:rows},totalCount:rows.length}}})});
test('client defaults to no network, validates key and bounds calls',async()=>{
 let calls=0;
 await assert.rejects(createTourClient({serviceKey:'test'}).getPage('searchFestival2'),/live mode/);
 await assert.rejects(createTourClient({serviceKey:'',allowNetwork:true}).getPage('searchFestival2'),/TOUR_API_KEY/);
 const client=createTourClient({serviceKey:'mock-only',allowNetwork:true,maxCalls:1,fetchImpl:async (url,options)=>{calls++;assert.equal(options.redirect,'error');assert.equal(url.searchParams.get('serviceKey'),'mock-only');return response([item])}});
 assert.equal((await client.getPage('searchFestival2',{eventStartDate:'20261221'})).items.length,1);
 assert.equal(calls,1);
 await assert.rejects(client.getPage('searchFestival2'),/budget/);
});
test('network exceptions never disclose credentials',async()=>{
 const client=createTourClient({serviceKey:'SECRET_VALUE',allowNetwork:true,fetchImpl:async()=>{throw Error('SECRET_VALUE')}});
 await assert.rejects(client.getPage('searchFestival2'),e=>!e.message.includes('SECRET_VALUE'));
});
test('adapter validates KST dates, 17-region names and keeps translation pending',()=>{
 assert.equal(normalizeTourItem(item).region,'Seoul');
 assert.equal(normalizeTourItem(item).translationStatus,'pending');
 assert.equal(normalizeTourItem({...item,eventenddate:''}).end,'2026-12-21');
 assert.throws(()=>normalizeTourItem({...item,addr1:'',contenttypeid:'99'}));
});
test('collector separates source staging from public content and deduplicates',async()=>{
 const client={getPage:async(op)=>({items:op==='searchFestival2'?[item]:[],totalCount:1})};
 const db=openCatalog();
 try{
  const dry=await collectPreview(client,{today:'2026-12-21'});
  assert.equal(dry.accepted,1);
  assert.equal(db.sourceCount(),0);
  const applied=await collectPreview(client,{today:'2026-12-21',onBatch:rows=>db.upsertSource(rows)});
  assert.equal(applied.staged,1);
  assert.equal(db.sourceCount(),1);
  assert.equal(db.all().length,0);
  await collectPreview(client,{today:'2026-12-21',onBatch:rows=>db.upsertSource(rows)});
  assert.equal(db.sourceCount(),1);
 }finally{db.close()}
});
test('adapter rejects invalid calendar dates, unsupported types and invalid explicit end dates',()=>{
 for(const patch of [{eventstartdate:'20260230'},{eventenddate:'20261301'},{modifiedtime:'20261220999999'},{modifiedtime:'20260230120000'},{contenttypeid:'99'}]){
  assert.throws(()=>normalizeTourItem({...item,...patch},{},'event'));
 }
 assert.equal(normalizeTourItem(item).sourceModifiedAt,'2026-12-20T10:10:10');
});
test('collection commits one deduplicated batch only after all pages succeed',async()=>{
 let calls=0,batches=0;
 const newer={...item,title:'변경 축제',modifiedtime:'20261220110101'};
 const db=openCatalog();
 try{
  const failure={getPage:async()=>{if(++calls===2)throw Error('upstream failure');return {items:[item],totalCount:1}}};
  await assert.rejects(collectPreview(failure,{today:'2026-12-21',onBatch:rows=>{batches++;db.upsertSource(rows)}}),/upstream failure/);
  assert.equal(batches,0);assert.equal(db.sourceCount(),0);
  calls=0;
  const result=await collectPreview({getPage:async()=>({items:++calls===1?[item,newer,item]:[],totalCount:3})},{today:'2026-12-21',onBatch:rows=>{batches++;db.upsertSource(rows)}});
  assert.deepEqual(result,{calls:3,fetched:3,accepted:1,skipped:0,duplicates:2,staged:1});
  assert.equal(batches,1);assert.equal(db.sourceAll()[0].titleKo,'변경 축제');
  db.upsertSource([normalizeTourItem(item)]);
  assert.equal(db.sourceAll()[0].titleKo,'변경 축제');
  assert.equal(db.sourceAll()[0].translationStatus,'pending');assert.equal(db.all().length,0);
 }finally{db.close()}
});

test('malformed success responses cannot silently become empty collections',async()=>{
 for(const body of [{},{totalCount:-1},{totalCount:1,items:''},{totalCount:1,items:{item:'bad'}}]){
  const client=createTourClient({serviceKey:'mock',allowNetwork:true,fetchImpl:async()=>({ok:true,json:async()=>({response:{header:{resultCode:'0000'},body}})})});
  await assert.rejects(client.getPage('searchFestival2'),e=>e.code==='format');
 }
});
test('staged source survives reopen without exposing untranslated data in catalog',()=>{
 const dir=mkdtempSync(join(tmpdir(),'nori-staging-'));
 const path=join(dir,'test.db');
 try{
  const row=normalizeTourItem(item);
  let repo=openCatalog(path);
  try{repo.upsertSource([row]);}finally{repo.close()}
  repo=openCatalog(path);
  try{
   assert.equal(repo.sourceCount(),1);
   assert.equal(repo.sourceAll()[0].sourceModifiedAt,'2026-12-20T10:10:10');
   assert.equal(repo.sourceAll()[0].translationStatus,'pending');
   assert.deepEqual(repo.all(),[]);
  }finally{repo.close()}
 }finally{rmSync(dir,{recursive:true,force:true})}
});
