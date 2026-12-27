import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { projectTeamDetail, createTeamDetailReader } from '../apps/api/team-detail.js';
import { recommendTravel } from '../packages/shared/travel-planner.js';

const row = { id: '123', category: 'Event', titleKo: '예시 행사', titleEn: 'Sample festival',
  overviewKo: '원문 설명', overviewEn: 'Translated description', regionEn: 'Seoul',
  address: '서울시 예시로', usageHoursKo: '10시', usageHoursEn: null, feeKo: '무료', feeEn: 'Free',
  homepageUrl: 'https://example.test/', latitude: 37.5, longitude: 127,
  startDate: '2027-01-01', endDate: null, isPrivate: false,
  images: [{id:'a',imageUrl:'https://example.test/a.jpg',publicNuriType:'Type3',sortOrder:0}] };
const options = { profile:'string-id', id:'123', locale:'en' };
test('team detail uses stored language fields and source grounded guide', () => {
  const item = projectTeamDetail(row,options);
  assert.equal(item.title,'Sample festival');
  assert.equal(item.guide.summary,'Translated description');
  assert.equal(item.guide.openingHours,null);
  assert.equal(item.guide.admission,'Free');
  assert.equal(item.guide.address,'서울시 예시로');
  assert.equal(item.end,'2027-01-01');
  assert.equal(item.guide.source,'team-catalog');
  assert.equal(projectTeamDetail(row,{...options,locale:'ko'}).guide.openingHours,'10시');
});
test('private, missing and untranslated records are not projected', () => {
  for (const input of [null,{...row,isPrivate:true},{...row,titleEn:null}]) assert.equal(projectTeamDetail(input,options),null);
  assert.throws(()=>projectTeamDetail({...row,isPrivate:undefined},options),/visibility/);
});
test('malformed identity, category, invalid date and profile fail closed', () => {
  assert.throws(()=>projectTeamDetail({...row,id:'124'},options),/identity/);
  assert.throws(()=>projectTeamDetail({...row,category:'other'},options),/category/);
  assert.throws(()=>projectTeamDetail({...row,startDate:'2027-02-30'},options),/period/);
  assert.throws(()=>projectTeamDetail(row,{...options,profile:'guess'}),/profile/);
});
test('images preserve rights designation and order without guessing license', () => {
  const item=projectTeamDetail({...row,images:[...row.images,
    {id:'b',imageUrl:'https://example.test/a.jpg',sortOrder:1,publicNuriType:'Type1'},
    {id:'c',imageUrl:'https://example.test/b.jpg',sortOrder:2,publicNuriType:'bad'},
    {id:'d',imageUrl:'javascript:alert(1)',sortOrder:3}]},options);
  assert.deepEqual(item.images.map(x=>x.publicNuriType),['Type3','Unknown']);
  assert.equal(item.images[0].source,'TourAPI (한국관광공사)');
});
test('integer contract uses numeric ID, keeps Korean address and does not call extra image API', () => {
  const raw={id:123,category:'PLACE',titleKo:'예시',titleEn:'Sample',overviewEn:'Source',regionEn:'Seoul',addressKo:'서울',useTimeKo:'10시',imageUrl:'https://example.test/a.jpg'};
  const item=projectTeamDetail(raw,{...options,profile:'integer-id'});
  assert.equal(item.type,'place');
  assert.equal(item.address,'서울');
  assert.equal(item.openingHours,null);
  assert.deepEqual(item.images,[]);
  assert.throws(()=>projectTeamDetail(raw,{...options,profile:'integer-id',id:'0123'}),/ID/);
});
test('coordinates are candidates, not promoted to reviewed itinerary', () => {
  const item=projectTeamDetail(row,options);
  assert.equal(item.coordinateSource,'team-catalog-unreviewed');
  const [result]=recommendTravel([item],{region:'Seoul',interest:'all',from:'2027-01-01',to:'2027-01-02'},'en');
  assert.equal(result.coordinates,null);
  assert.equal(result.source,'team-catalog');
  assert.equal(projectTeamDetail({...row,latitude:127},options).coordinates,null);
});
test('local HTTP GraphQL transport sends selected typed query and never calls TourAPI', async t => {
  const server=createServer(async(req,res)=>{
    assert.equal(req.url,'/api/graphql');
    assert.equal(req.method,'POST');
    const chunks=[]; for await(const chunk of req) chunks.push(chunk);
    const body=JSON.parse(Buffer.concat(chunks).toString());
    assert.match(body.query,/\$id: String!/);
    assert.equal(body.variables.id,'123');
    res.setHeader('content-type','application/json');res.end(JSON.stringify({data:{content:row}}));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const read=createTeamDetailReader({profile:'string-id',endpoint:'http://127.0.0.1:'+server.address().port+'/api/graphql'});
  assert.equal((await read('123','en')).title,'Sample festival');
});
test('GraphQL errors and network failures do not return sample data or retry', async () => {
  let calls=0;
  const read=createTeamDetailReader({profile:'integer-id',endpoint:'http://localhost:4000/api/graphql',
    fetchImpl:async(_url,init)=>{calls++; const body=JSON.parse(init.body);assert.equal(body.variables.id,123);assert.match(body.query,/\$id: Int!/);return {ok:true,json:async()=>({data:{content:null},errors:[{message:'bad'}]})};}});
  await assert.rejects(()=>read('123'),/contract error/);
  assert.equal(calls,1);
  assert.throws(()=>createTeamDetailReader({profile:'integer-id',endpoint:'http://localhost:4000/catalog'}),/endpoint/);
});
