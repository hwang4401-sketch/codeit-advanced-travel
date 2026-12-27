import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTravelQuery,recommendTravel} from '../packages/shared/travel-planner.js';
import {fixtures} from '../packages/shared/catalog.js';
import {createApi} from '../apps/api/server.js';
const query=(s={})=>parseTravelQuery(new URLSearchParams({region:'Seoul',interest:'all',from:'2026-12-28',to:'2026-12-29',...s}));
test('query validation rejects invalid region, interest, dates and long trips',()=>{
  for(const fields of [{region:'unknown'},{interest:'unknown'},{from:'2026-02-30'},{to:'2026-12-27'},{to:'2027-01-04'}])assert.throws(()=>query(fields));
});
test('recommendations apply region, interest and inclusive event dates',()=>{
  assert.deepEqual(recommendTravel(fixtures,query()).map(x=>x.id),['demo-1','demo-3']);
  assert.deepEqual(recommendTravel(fixtures,query({interest:'museum'})).map(x=>x.id),['demo-3']);
  assert.deepEqual(recommendTravel(fixtures,query({from:'2026-12-31',to:'2026-12-31'})).map(x=>x.id),['demo-1','demo-3']);
  assert.deepEqual(recommendTravel(fixtures,query({from:'2027-01-01',to:'2027-01-01'})).map(x=>x.id),['demo-3']);
  assert.deepEqual(recommendTravel(fixtures,query({region:'Busan'})),[]);
});
test('recommendation API validates requests and localizes titles',async()=>{
  const server=createApi();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try {const base='http://127.0.0.1:'+server.address().port;
    assert.equal((await fetch(base+'/recommendations')).status,400);
    const response=await fetch(base+'/recommendations?region=Seoul&from=2026-12-28&to=2026-12-29&lang=ko');
    assert.equal(response.status,200);
    const data=await response.json();assert.equal(data.mode,'local-rules');assert.match(data.items[0].title,/예시/);
  }finally{await new Promise(r=>server.close(r));}
});
import {buildItinerary,orderSampleStops} from '../packages/shared/travel-planner.js';
test('itinerary respects event dates, daily limits, uniqueness and empty days',()=>{
  const q=query({from:'2026-12-31',to:'2027-01-02'});
  const result=buildItinerary(recommendTravel(fixtures,q),q);
  assert.equal(result.days.length,3);
  assert.ok(result.days[0].stops.some(x=>x.id==='demo-1'));
  assert.equal(result.days.flatMap(x=>x.stops).length,2);
  assert.equal(result.days[2].stops.length,0);
  const many=Array.from({length:5},(_,i)=>({id:'p'+i,type:'place',score:1,source:'reviewed-source'}));
  const one=buildItinerary(many,query({to:'2026-12-28'}));
  assert.equal(one.days[0].stops.length,3);assert.equal(one.unassigned.length,2);
  assert.equal(one.days[0].method,'no-coordinates');assert.equal(one.days[0].distanceUnits,null);
});
test('demo route is visibly synthetic and unknown coordinates cannot produce distance',()=>{
  const q=query({to:'2026-12-28'});
  const day=buildItinerary(recommendTravel(fixtures,q),q).days[0];
  assert.equal(day.method,'sample-nearest-neighbor');assert.equal(day.distanceUnits,2.2);
  assert.equal(day.stops.length,2);
  assert.equal(orderSampleStops([{id:'demo-1',source:'sample'},{id:'tour-1',source:'reviewed-source'}]).distanceUnits,null);
});
test('itinerary API returns daily plan and rejects malformed trip',async()=>{
 const server=createApi();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const base='http://127.0.0.1:'+server.address().port;
  const result=await fetch(base+'/itinerary?region=Seoul&from=2026-12-28&to=2026-12-28');
  assert.equal(result.status,200);const body=await result.json();
  assert.equal(body.mode,'local-illustrative');assert.equal(body.days[0].stops.length,2);
  assert.equal((await fetch(base+'/itinerary?region=Seoul&from=bad&to=2026-12-28')).status,400);
 }finally{await new Promise(r=>server.close(r));}
});
