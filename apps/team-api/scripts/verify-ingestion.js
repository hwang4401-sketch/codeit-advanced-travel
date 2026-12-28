import 'reflect-metadata';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { createDb } from '../dist/catalog.js';
import { TourStagingRepository,guardLocalTourWrite } from '../dist/tour-staging.js';
import { collectTeamPreview,normalizeTeamTourItem } from './tour-source-input.js';
import { createTourClient } from '../../api/tour-client.js';
import { todayKst } from '../../../packages/shared/catalog.js';
const today=todayKst();
const shifted=days=>{const d=new Date(today+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10).replaceAll('-','')};
const edited=shifted(-1)+'120000';
const eventTask={operation:'searchFestival2',params:{},typeHint:'event'};
const placeTask={operation:'areaBasedList2',params:{contentTypeId:'12'},typeHint:'place'};
const event={contentid:'81001',contenttypeid:'15',title:'합성 연동 축제',addr1:'울산광역시',areacode:'7',modifiedtime:edited,
  eventstartdate:shifted(-1),eventenddate:shifted(4),firstimage:'https://example.invalid/source.jpg',mapx:'129.3',mapy:'35.5',
  cpyrhtDivCd:'Type3',serviceKey:'DO_NOT_STORE'};
const place={contentid:'81002',contenttypeid:'12',title:'합성 연동 여행지',addr1:'부산광역시',areacode:'6',modifiedtime:edited};
const culture={...place,contentid:'81003',contenttypeid:'14',title:'합성 검수 대기 문화시설'};
let mockCalls=0;
function client({ev=event,fail=false}={}) {
  return createTourClient({serviceKey:'mock-only',allowNetwork:true,maxCalls:3,fetchImpl:async url=>{
    mockCalls++;assert.equal(url.hostname,'apis.data.go.kr');assert.equal(url.searchParams.get('serviceKey'),'mock-only');
    const festival=url.pathname.endsWith('searchFestival2');
    if(fail&&!festival)throw new Error('Synthetic upstream unavailable');
    const rows=festival?[ev,ev,{...ev,contentid:'0'}]:url.searchParams.get('contentTypeId')==='12'?[place]:[culture];
    return {ok:true,status:200,json:async()=>({response:{header:{resultCode:'0000'},body:{totalCount:rows.length,items:{item:rows}}}})};
  }});
}
const local={DATABASE_URL:'postgresql://nori_preview@127.0.0.1:5432/nori_team_preview',NORI_DISPOSABLE_DB:'yes'};
guardLocalTourWrite(local);
for(const env of [{...local,NORI_DISPOSABLE_DB:'no'},{...local,DATABASE_URL:'postgresql://nori_preview@remote.example:5432/nori_team_preview'},
  {...local,NORI_RUNTIME_MODE:'team-deployment'},{...local,DATABASE_URL:local.DATABASE_URL+'?host=remote.example'},
  {...local,DATABASE_URL:local.DATABASE_URL.replace('nori_preview@','other@')},{...local,DATABASE_URL:local.DATABASE_URL.replace(':5432','')}])
  assert.throws(()=>guardLocalTourWrite(env));
const repo=new TourStagingRepository();
const app=await NestFactory.create(AppModule,{logger:false,abortOnError:false});
const db=createDb();
try {
  await app.listen(0,'127.0.0.1');
  const endpoint=(await app.getUrl())+'/api/graphql';
  async function gql(query,variables={}){
    const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query,variables})});
    assert.equal(response.status,200);const result=await response.json();assert.equal(result.errors,undefined,JSON.stringify(result.errors));return result.data;
  }
  const detail=async id=>(await gql('query($id:String!){content(id:$id){id titleKo titleEn regionEn startDate endDate isPrivate latitude longitude overviewKo images{id}}}',{id:'tour-'+id})).content;
  const events=async search=>(await gql('query($search:String){events(search:$search){items{id titleKo titleEn regionEn representativeImageUrl}}}',{search})).events.items;
  const places=async search=>(await gql('query($search:String){places(search:$search){items{id titleKo titleEn regionEn representativeImageUrl}}}',{search})).places.items;
  const collect=(c=client(),r=repo)=>collectTeamPreview(c,r,{today});
  const dry=await collect(client(),null);assert.equal(dry.accepted,3);assert.equal(dry.staged,0);assert.equal((await repo.list()).length,0);
  await assert.rejects(collect(client({fail:true})),/network\/timeout/);assert.equal((await repo.list()).length,0);
  const staged=await collect();assert.deepEqual(staged.writes,{created:3,updated:0,unchanged:0,stale:0});
  assert.equal(staged.duplicates,1);assert.equal(staged.skipped,1);
  for(const id of ['81001','81002','81003'])assert.equal(await detail(id),null);
  assert.equal((await events('합성 연동')).length,0);assert.equal((await places('합성 연동')).length,0);
  const first=await repo.show('81001');
  assert.equal(first.source.reviewStatus,'Pending');assert.equal(first.content.sourceContentTypeId,15);
  assert.equal(first.content.areaCode,'7');assert.equal(first.content.isPrivate,true);
  assert.equal(JSON.parse(first.source.rawJson).mapx,event.mapx);assert.ok(!first.source.rawJson.includes('DO_NOT_STORE'));
  assert.equal(first.content.latitude,null);assert.equal(first.content.representativeImageUrl,null);
  assert.equal((await repo.show('81003')).content.sourceContentTypeId,14);
  await assert.rejects(repo.saveDraft('81001','stale','Synthetic Pipeline Festival'),/Source changed/);
  await assert.rejects(repo.saveDraft('81001',first.source.sourceRevision,'가상'),/English title/);
  const oldDraft=await repo.saveDraft('81001',first.source.sourceRevision,'Synthetic Pipeline Festival Draft');
  const draft=await repo.saveDraft('81001',first.source.sourceRevision,'Synthetic Pipeline Festival');
  assert.equal(await detail('81001'),null);
  await assert.rejects(repo.approveDraft('81001',oldDraft.reviewToken),/review again/);
  await repo.approveDraft('81001',draft.reviewToken);
  await assert.rejects(repo.approveDraft('81001',draft.reviewToken),/review again/);
  const published=await detail('81001');
  assert.equal(published.titleEn,'Synthetic Pipeline Festival');assert.equal(published.regionEn,'Ulsan');
  assert.equal(published.latitude,null);assert.equal(published.overviewKo,null);assert.deepEqual(published.images,[]);
  assert.equal((await events('Synthetic Pipeline Festival'))[0].representativeImageUrl,null);
  const cli=fileURLToPath(new URL('./review-team-tour.js',import.meta.url));
  function run(...args){const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);return JSON.parse(result.stdout)}
  const source=run('show','81002').source;
  const pDraft=run('draft','81002',source.sourceRevision,'Synthetic Pipeline Place');
  assert.equal(await detail('81002'),null);
  run('approve','81002',pDraft.reviewToken);
  assert.equal((await places('Synthetic Pipeline Place'))[0].regionEn,'Busan');
  assert.equal((await detail('81002')).titleKo,'합성 연동 여행지');
  assert.equal(await detail('81003'),null);
  // Unexpected images cannot be published by a title-only approval.
  const cSource=(await repo.show('81003')).source;
  const cDraft=await repo.saveDraft('81003',cSource.sourceRevision,'Synthetic Culture Pending');
  await db.orm.public.ContentImage.create({id:'unreviewed-pipeline-image',contentId:'tour-81003',
    imageUrl:'https://example.invalid/unreviewed.jpg',publicNuriType:'Unknown',sortOrder:0});
  await assert.rejects(repo.approveDraft('81003',cDraft.reviewToken),/rights review/);
  assert.equal(await detail('81003'),null);
  const replay=await collect();assert.deepEqual(replay.writes,{created:0,updated:0,unchanged:3,stale:0});
  assert.equal((await repo.show('81001')).source.reviewStatus,'Approved');
  const stale=normalizeTeamTourItem({...event,modifiedtime:shifted(-2)+'120000',title:'오래된 자료'},eventTask);
  assert.deepEqual(await repo.stageBatch([stale]),{created:0,updated:0,unchanged:0,stale:1});
  assert.equal((await detail('81001')).titleKo,'합성 연동 축제');
  // An updated event that now ends in the past must not leave its old future dates visible.
  const ended={...event,eventenddate:shifted(-1)};
  const expiredChange=await collect(client({ev:ended}));assert.equal(expiredChange.writes.updated,1);
  assert.equal(await detail('81001'),null);assert.equal((await events('Synthetic Pipeline Festival')).length,0);
  const endedSource=await repo.show('81001');
  const endedDraft=await repo.saveDraft('81001',endedSource.source.sourceRevision,'Synthetic Ended Festival');
  await repo.approveDraft('81001',endedDraft.reviewToken);
  assert.equal((await detail('81001')).titleEn,'Synthetic Ended Festival');
  assert.equal((await events('Synthetic Ended Festival')).length,0);
  // Equal timestamp, changed content must also revoke prior translation.
  const revised={...event,title:'합성 연동 축제 수정'};
  const result=await collect(client({ev:revised}));assert.equal(result.writes.updated,1);
  assert.equal(await detail('81001'),null);
  assert.equal((await events('Synthetic Pipeline Festival')).length,0);
  await assert.rejects(repo.approveDraft('81001',draft.reviewToken),/review again/);
  await assert.rejects(repo.saveDraft('81001',first.source.sourceRevision,'Synthetic Old'),/Source changed/);
  const rev=await repo.show('81001');assert.equal(rev.source.reviewStatus,'Pending');
  const fresh=await repo.saveDraft('81001',rev.source.sourceRevision,'Synthetic Pipeline Festival Revised');
  // Concurrent source replacement/approval must finish with the newer source private, regardless of order.
  const newer=normalizeTeamTourItem({...revised,modifiedtime:shifted(0)+'120000'},eventTask);
  const concurrent=await Promise.allSettled([repo.approveDraft('81001',fresh.reviewToken),repo.stageBatch([newer])]);
  assert.equal(concurrent[1].status,'fulfilled');assert.equal(await detail('81001'),null);
  const newest=await repo.show('81001');
  const finalDraft=await repo.saveDraft('81001',newest.source.sourceRevision,'Synthetic Pipeline Festival Revised');
  await repo.approveDraft('81001',finalDraft.reviewToken);
  assert.equal((await detail('81001')).titleEn,'Synthetic Pipeline Festival Revised');
  // A source ID colliding with existing manually owned content cannot overwrite it or leave a partial batch.
  await db.orm.public.Content.create({id:'tour-81008',category:'Place',sourceContentTypeId:12,titleKo:'독립 레코드',titleEn:'Independent record',areaCode:'6',isPrivate:true});
  const a=normalizeTeamTourItem({...place,contentid:'81007'},placeTask),b=normalizeTeamTourItem({...place,contentid:'81008'},placeTask);
  await assert.rejects(repo.stageBatch([a,b]));
  await assert.rejects(repo.show('81007'),/Unknown/);
  assert.equal(await db.orm.public.Content.where({id:'tour-81007'}).first(),null);
  assert.equal((await db.orm.public.Content.where({id:'tour-81008'}).first()).titleEn,'Independent record');
  assert.equal((await repo.list()).length,3);
  console.log('PASS: mocked TourAPI → normalized source → transactional PostgreSQL staging → explicit review → GraphQL, duplicate/stale/change/rollback/concurrency/privacy guards; mock calls='+mockCalls);
} finally {await db.close();await repo.close();await app.close();}
