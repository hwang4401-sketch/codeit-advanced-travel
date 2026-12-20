import {test} from 'node:test';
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
 const client=createTourClient({serviceKey:'mock-only',allowNetwork:true,maxCalls:1,fetchImpl:async url=>{calls++;assert.equal(url.searchParams.get('serviceKey'),'mock-only');return response([item])}});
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
