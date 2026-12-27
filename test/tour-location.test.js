import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeTourItem} from '../apps/api/tour-adapter.js';
import {openCatalog} from '../apps/api/repository.js';
import {parseTourPoint,haversineKm} from '../packages/shared/geo.js';

const raw={contentid:'901',contenttypeid:'12',title:'가상 위치',addr1:'서울특별시',modifiedtime:'20261228100000',mapx:'127.01',mapy:'37.5'};
const fixture=normalizeTourItem(raw);
function approveTitle(repo){
 const d=repo.saveTranslation('901',{titleEn:'Synthetic Place',expectedSourceRevision:repo.translationSource('901').sourceRevision});
 repo.approveTranslation('901',d.reviewToken);
}
test('TourAPI coordinates are parsed strictly with longitude first and missing inputs rejected',()=>{
 assert.deepEqual(fixture.coordinates,{latitude:37.5,longitude:127.01});
 for(const pair of [['','37'],['127',''],['37','127'],['0','0'],['0x7f','37'],['127','NaN'],[true,37]])assert.equal(parseTourPoint(...pair),null);
 assert.equal(normalizeTourItem({...raw,mapx:''}).coordinates,null);
 assert.ok(haversineKm({latitude:37.5,longitude:127},{latitude:37.5,longitude:127.01})>0.8);
});
test('coordinates stay hidden until separately approved; duplicate and stale source are safe',()=>{
 const repo=openCatalog();
 try{
  repo.upsertSource([fixture]);approveTitle(repo);
  assert.equal(repo.reviewedTourAll()[0].coordinates,null);
  const token=repo.locationSource('901').location.reviewToken;
  assert.throws(()=>repo.approveLocation('901','bad-token'));
  repo.approveLocation('901',token);
  assert.deepEqual(repo.reviewedTourAll()[0].coordinates,fixture.coordinates);
  repo.upsertSource([fixture]);
  assert.equal(repo.locationSource('901').location.reviewStatus,'approved');
  repo.upsertSource([{...fixture,sourceModifiedAt:'2026-12-27T10:00:00',coordinates:null}]);
  assert.equal(repo.locationSource('901').location.reviewStatus,'approved');
  repo.upsertSource([{...fixture,coordinates:{latitude:37.51,longitude:127.01}}]);
  assert.equal(repo.reviewedTourAll()[0].coordinates,null);
  assert.throws(()=>repo.approveLocation('901',token));
  repo.approveLocation('901',repo.locationSource('901').location.reviewToken);
  repo.upsertSource([{...fixture,coordinates:null}]);
  assert.equal(repo.reviewedTourAll()[0].coordinates,null);
 }finally{repo.close()}
});
test('source revision changes revoke approval even with identical coordinates',()=>{
 const repo=openCatalog();
 try{
  repo.upsertSource([fixture]);approveTitle(repo);
  const token=repo.locationSource('901').location.reviewToken;repo.approveLocation('901',token);
  repo.upsertSource([{...fixture,titleKo:'변경된 가상 위치'}]);
  assert.deepEqual(repo.reviewedTourAll(),[]);
  approveTitle(repo);
  assert.equal(repo.reviewedTourAll()[0].coordinates,null);
  assert.throws(()=>repo.approveLocation('901',token));
 }finally{repo.close()}
});
import {recommendTravel,buildItinerary,orderTravelStops,parseTravelQuery} from '../packages/shared/travel-planner.js';
import {createApi} from '../apps/api/server.js';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('reviewed geographic points calculate straight-line distance without mixed or missing coordinates',()=>{
 const item=(id,lon)=>({id,source:'reviewed-source',coordinateSource:'reviewed-tourapi',coordinates:{latitude:37.5,longitude:lon}});
 const first=item('a',127),far=item('b',127.04),near=item('c',127.01);
 const result=orderTravelStops([first,far,near]);
 assert.deepEqual(result.stops.map(x=>x.id),['a','c','b']);
 assert.equal(result.method,'reviewed-straight-line');
 assert.equal(result.distanceKm,3.5);
 assert.equal(orderTravelStops([first,{...near,coordinateSource:null}]).method,'no-coordinates');
 assert.equal(orderTravelStops([first,{id:'demo-1',source:'sample'}]).method,'no-coordinates');
});
test('reviewed API connects separately approved coordinate records to itinerary but never the demo mode',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'nori-location-')),path=join(dir,'data.db');
 const repo=openCatalog(path);
 try{
  for(const [id,lon] of [['901','127.01'],['902','127.03']]){
   const row=normalizeTourItem({...raw,contentid:id,mapx:lon});
   repo.upsertSource([row]);
   const d=repo.saveTranslation(id,{titleEn:'Synthetic Place '+id,expectedSourceRevision:repo.translationSource(id).sourceRevision});
   repo.approveTranslation(id,d.reviewToken);
   repo.approveLocation(id,repo.locationSource(id).location.reviewToken);
  }
 }finally{repo.close()}
 const server=createApi({catalogPath:path,includeReviewedTour:true});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const result=await(await fetch('http://127.0.0.1:'+server.address().port+'/itinerary?region=Seoul&from=2026-12-28&to=2026-12-28')).json();
  assert.equal(result.mode,'reviewed-source');
  assert.equal(result.days[0].method,'reviewed-straight-line');
  assert.equal(result.days[0].distanceKm,1.8);
  assert.ok(result.items.every(x=>x.coordinateSource==='reviewed-tourapi'));
 }finally{await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true})}
});
