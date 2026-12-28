import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeTeamTourItem,selectTeamDuplicate,collectTeamPreview} from '../apps/team-api/scripts/tour-source-input.js';
import {createTourClient} from '../apps/api/tour-client.js';
const event={operation:'searchFestival2',params:{},typeHint:'event'};
const place={operation:'areaBasedList2',params:{contentTypeId:'12'},typeHint:'place'};
const culture={operation:'areaBasedList2',params:{contentTypeId:'14'},typeHint:'place'};
const raw={contentid:'81001',contenttypeid:'15',title:'합성 행사',areacode:7,addr1:'울산광역시',
  modifiedtime:'20261228100000',eventstartdate:'20261228',eventenddate:'20261231',
  firstimage:'https://example.invalid/a.jpg',mapx:'129.3',mapy:'35.5',serviceKey:'NEVER_STORE'};
const response=rows=>({ok:true,status:200,json:async()=>({response:{header:{resultCode:'0000'},body:{totalCount:rows.length,items:{item:rows}}}})});
test('team source maps original event type and region while retaining only allowlisted raw fields',()=>{
  const item=normalizeTeamTourItem(raw,event);
  assert.equal(item.sourceContentTypeId,15);assert.equal(item.areaCode,'7');assert.equal(item.type,'event');
  assert.equal(item.start,'2026-12-28');assert.equal(item.end,'2026-12-31');
  assert.equal(JSON.parse(item.rawJson).firstimage,raw.firstimage);
  assert.equal(JSON.parse(item.rawJson).mapx,raw.mapx);assert.ok(!item.rawJson.includes('NEVER_STORE'));
  assert.equal(item.titleEn,undefined);assert.equal(item.representativeImageUrl,undefined);
});
test('place and culture source types stay distinct; missing area code may use recognized address',()=>{
  const source={...raw,contenttypeid:undefined,areacode:undefined,contentid:'81002'};
  delete source.contenttypeid;delete source.areacode;
  for(const [task,id] of [[place,12],[culture,14]]){
    const row=normalizeTeamTourItem(source,task);
    assert.equal(row.sourceContentTypeId,id);assert.equal(row.areaCode,'7');assert.equal(row.start,null);assert.equal(row.end,null);
  }
});
test('team adapter rejects conflicting category, invalid area, mismatched address and malformed records',()=>{
  for(const patch of [{contenttypeid:'14'},{areacode:'99'},{areacode:'1'},{eventenddate:'20261227'},{contentid:'0'},
    {contentid:'001'},{title:123},{overview:'x'.repeat(33000)},{firstimage:{bad:true}}]){
    assert.throws(()=>normalizeTeamTourItem({...raw,...patch},event),/Invalid|Incomplete/);
  }
});
test('duplicate selection accepts identical records and newest version, rejects ambiguous equal-version changes',()=>{
  const one=normalizeTeamTourItem(raw,event),same=normalizeTeamTourItem(raw,event);
  const newer=normalizeTeamTourItem({...raw,title:'변경',modifiedtime:'20261228120000'},event);
  assert.equal(selectTeamDuplicate(one,same),one);
  assert.equal(selectTeamDuplicate(newer,one),newer);assert.equal(selectTeamDuplicate(one,newer),newer);
  assert.throws(()=>selectTeamDuplicate(one,normalizeTeamTourItem({...raw,title:'충돌'},event)),/Conflicting/);
});
test('bounded mock HTTP collection dry-run and failed later page never write a partial batch',async()=>{
  let calls=0,writes=0;
  const repo={stageBatch:async()=>{writes++;return {created:1,updated:0,unchanged:0,stale:0}}};
  const create=(fail=false)=>createTourClient({serviceKey:'mock-only',allowNetwork:true,maxCalls:3,fetchImpl:async url=>{
    calls++;assert.equal(url.hostname,'apis.data.go.kr');
    if(fail && calls===2)throw new Error('mock failure');
    return response(url.pathname.endsWith('searchFestival2')?[raw]:[]);
  }});
  const dry=await collectTeamPreview(create(),null,{today:'2026-12-28'});
  assert.equal(dry.accepted,1);assert.equal(dry.staged,0);assert.equal(writes,0);
  calls=0;await assert.rejects(collectTeamPreview(create(true),repo,{today:'2026-12-28'}),/network\/timeout/);
  assert.equal(writes,0);
  calls=0;const applied=await collectTeamPreview(create(),repo,{today:'2026-12-28'});
  assert.equal(applied.staged,1);assert.equal(writes,1);assert.equal(applied.writes.created,1);
});
test('equal-version conflicting source in one mock batch aborts before writing',async()=>{
  let written=false;
  const repo={stageBatch:async()=>{written=true}};
  const client={getPage:async op=>({items:op==='searchFestival2'?[raw,{...raw,title:'충돌'}]:[],totalCount:2})};
  await assert.rejects(collectTeamPreview(client,repo,{today:'2026-12-28'}),/Conflicting/);
  assert.equal(written,false);
});
