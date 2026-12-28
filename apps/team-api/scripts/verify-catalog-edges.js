import 'reflect-metadata';
import assert from 'node:assert/strict';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { createDb } from '../dist/catalog.js';
import { guardLocalTourWrite } from '../dist/tour-staging.js';
import { todayKst } from '../../../packages/shared/catalog.js';
const day=todayKst(), shift=(days,hour=0)=>{const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);d.setUTCHours(hour);return d};
const base={category:'Event',sourceContentTypeId:15,titleKo:'QA 경계',titleEn:'QA edge valid',areaCode:'1',
  isPrivate:false,startDate:shift(2),endDate:shift(4)};
guardLocalTourWrite(process.env);
const db=createDb();
const app=await NestFactory.create(AppModule,{logger:false,abortOnError:false});
const rows=[
  {...base,id:'qa-edge-a',titleEn:'QA edge first'},
  {...base,id:'qa-edge-b',titleEn:'QA edge second',startDate:shift(3,16),endDate:shift(3)},
  {...base,id:'qa-edge-blank-en',titleEn:' \t\u00a0'},
  {...base,id:'qa-edge-blank-ko',titleKo:' \n\u3000'},
  {...base,id:'qa-edge-reversed',startDate:shift(5),endDate:shift(4)},
  {...base,id:'qa edge invalid-id'},
  {...base,id:'qa-place-valid',category:'Place',sourceContentTypeId:12,startDate:null,endDate:null,titleEn:'QA place valid'},
  {...base,id:'qa-place-blank',category:'Place',sourceContentTypeId:12,startDate:null,endDate:null,titleEn:'\uFEFF\t'},
];
try{
  for(const row of rows)await db.orm.public.Content.create(row);
  await app.listen(0,'127.0.0.1');
  const endpoint=(await app.getUrl())+'/api/graphql';
  async function gql(query,variables){
    const res=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query,variables})});
    assert.equal(res.status,200);return res.json();
  }
  const q='query($cursor:String,$limit:Int,$to:String){events(search:"QA",areaCode:"1",cursor:$cursor,limit:$limit,periodTo:$to){items{id titleKo titleEn} nextCursor}}';
  const first=await gql(q,{limit:1});
  assert.equal(first.errors,undefined,JSON.stringify(first.errors));
  assert.deepEqual(first.data.events.items.map(x=>x.id),['qa-edge-a'],'Invalid entries must not preempt a valid result');
  const second=await gql(q,{limit:1,cursor:first.data.events.nextCursor});
  assert.deepEqual(second.data.events.items.map(x=>x.id),['qa-edge-b']);
  assert.equal(second.data.events.nextCursor,null,'Invalid rows must not create fake next pages');
  const full=await gql(q,{limit:50});
  assert.deepEqual(full.data.events.items.map(x=>x.id),['qa-edge-a','qa-edge-b']);
  const to=await gql(q,{limit:50,to:shift(3).toISOString().slice(0,10)});
  assert.deepEqual(to.data.events.items.map(x=>x.id),['qa-edge-a','qa-edge-b'],'Period end includes all hours of that calendar day');
  for(const id of ['qa-edge-blank-en','qa-edge-blank-ko','qa-edge-reversed']){
    const detail=await gql('query($id:String!){content(id:$id){id}}',{id});assert.equal(detail.data.content,null);
  }
  const places=await gql('query{places(search:"QA",areaCode:"1"){items{id} nextCursor}}');
  assert.deepEqual(places.data.places.items.map(x=>x.id),['qa-place-valid']);
  assert.equal(places.data.places.nextCursor,null);
  console.log('PASS: malformed catalog rows excluded consistently before pagination, inclusive end day');
}finally{
  await app.close();
  for(const row of rows)await db.orm.public.Content.where({id:row.id}).delete();
  await db.close();
}
