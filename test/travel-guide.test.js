import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildGuide,validDate} from '../packages/shared/travel-guide.js';
import {createApi} from '../apps/api/server.js';

test('source guide retains only supplied facts and leaves unknown fields null',()=>{
  const input={id:'demo-1',type:'event',region:'Seoul',start:'2026-12-20',end:'2026-12-31',description:'  Source   text. '};
  const guide=buildGuide(input);
  assert.equal(guide.summary,'Source text.');
  assert.deepEqual(guide.period,{start:'2026-12-20',end:'2026-12-31'});
  for(const field of ['address','openingHours','admission','closed']) assert.equal(guide[field],null);
  assert.equal(guide.source,'sample');
  assert.equal(input.description,'  Source   text. ');
  assert.equal(buildGuide({type:'place'}).summary,null);
  assert.equal(validDate('2026-02-30'),false);
  assert.equal(Array.from(buildGuide({description:'가'.repeat(250)}).summary).length,180);
});
test('catalog detail exposes localized source guide',async()=>{
  const app=createApi();
  await new Promise(r=>app.listen(0,'127.0.0.1',r));
  try {
    const response=await fetch('http://127.0.0.1:'+app.address().port+'/catalog/demo-1?lang=ko');
    const item=await response.json();
    assert.equal(item.guide.source,'sample');
    assert.equal(item.guide.summary,item.description);
    assert.equal(item.guide.admission,null);
  } finally {await new Promise(r=>app.close(r));}
});
test('bilingual visitor guidance is general and never fabricates venue-specific rules',()=>{
  const museum={id:'demo-3',type:'place'};
  assert.equal(buildGuide(museum).category,'museum');
  assert.match(buildGuide(museum,'ko').culturalContext,/박물관/);
  assert.match(buildGuide(museum,'en').culturalContext,/museum/);
  assert.equal(buildGuide(museum).cultureContextKind,'general-visitor-guidance');
  assert.equal(buildGuide({id:'tour-123',type:'event'}).culturalContext,null);
});
