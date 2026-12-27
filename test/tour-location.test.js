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
