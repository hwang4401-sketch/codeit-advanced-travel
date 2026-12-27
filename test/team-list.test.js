import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogMode, createPreviewReader, localPreviewEndpoint } from '../packages/shared/team-list.js';
const url='http://127.0.0.1:4100/api/graphql';
const row={id:'source-1',titleKo:'예시 행사',titleEn:'Sample event',regionEn:'Seoul',startDate:'2027-01-01',endDate:null,isOngoing:false};
const response=body=>({ok:true,json:async()=>body});
test('preview mode is explicit and rejects remote or invalid endpoints',()=>{
  assert.equal(catalogMode({}),'local');
  assert.equal(catalogMode({NORI_CATALOG_MODE:'team-preview'}),'team-preview');
  assert.throws(()=>catalogMode({NORI_CATALOG_MODE:'other'}));
  assert.equal(localPreviewEndpoint(url),url);
  for(const candidate of ['https://example.test/api/graphql','http://localhost:4100/api/graphql?x=1','http://localhost/api/graphql','http://user:pass@localhost:4100/api/graphql'])assert.throws(()=>localPreviewEndpoint(candidate));
});
test('event list sends typed filters and preserves returned cursor',async()=>{
  const read=createPreviewReader({endpoint:url,fetchImpl:async(_url,init)=>{
    const {query,variables}=JSON.parse(init.body);
    assert.match(query,/query PreviewEvents/);
    assert.deepEqual(variables,{search:'축제',areaCode:'1',limit:12,cursor:null,periodFrom:'2027-01-01',periodTo:null});
    assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');
    return response({data:{events:{items:[row],nextCursor:'12.abcdefghijklmnop'}}});
  }});
  const result=await read.list({type:'event',q:'축제',region:'Seoul',from:'2027-01-01'});
  assert.equal(result.nextCursor,'12.abcdefghijklmnop');assert.equal(result.items[0].title,'예시 행사');assert.equal(result.items[0].end,'2027-01-01');
});
test('place list has a separate query and no period fields',async()=>{
  const read=createPreviewReader({endpoint:url,fetchImpl:async(_url,init)=>{
    const {query,variables}=JSON.parse(init.body);
    assert.match(query,/query PreviewPlaces/);assert.ok(!Object.hasOwn(variables,'periodFrom'));
    return response({data:{places:{items:[{...row,id:'place-1'}],nextCursor:null}}});
  }});
  const result=await read.list({type:'place',locale:'en'});assert.equal(result.items[0].start,null);assert.equal(result.items[0].title,'Sample event');
});
test('invalid input does not issue a network call',async()=>{
  const read=createPreviewReader({endpoint:url,fetchImpl:async()=>{assert.fail('No request expected')}});
  for(const input of [{type:'place',from:'2027-01-01'},{type:'event',from:'2027-02-30'},{type:'event',cursor:'bad'},{type:'event',region:'unknown'}])await assert.rejects(()=>read.list(input),/filters/);
});
test('errors, duplicate IDs, malformed pagination and dates fail instead of falling back',async()=>{
  for(const body of [{errors:[{message:'bad'}],data:{events:null}},{data:{events:{items:[row,row],nextCursor:null}}},{data:{events:{items:[row],nextCursor:'bad'}}},{data:{events:{items:[{...row,startDate:null}],nextCursor:null}}}]){
    const read=createPreviewReader({endpoint:url,fetchImpl:async()=>response(body)});
    await assert.rejects(()=>read.list({type:'event'}));
  }
});
test('detail uses unchanged GraphQL ID in the frontend route',async()=>{
  const read=createPreviewReader({endpoint:url,fetchImpl:async(_url,init)=>{
    assert.equal(JSON.parse(init.body).variables.id,'source-1');
    return response({data:{content:{...row,category:'Event',isPrivate:false,images:[]}}});
  }});
  const item=await read.detail('source-1','en');
  assert.equal(item.id,'source-1');assert.equal(item.title,'Sample event');assert.equal(item.mode,'team-preview');
});
