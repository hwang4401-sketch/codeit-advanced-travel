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
