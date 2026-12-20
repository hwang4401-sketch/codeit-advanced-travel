import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApi} from '../apps/api/server.js';
import {createWeb} from '../apps/web/server.js';
async function check(server,fn){await new Promise(r=>server.listen(0,'127.0.0.1',r));try{await fn(`http://127.0.0.1:${server.address().port}`)}finally{await new Promise(r=>server.close(r))}}
test('API health and missing route',()=>check(createApi(),async url=>{let r=await fetch(url+'/health');assert.equal(r.status,200);assert.equal((await r.json()).mode,'prototype');assert.equal((await fetch(url+'/missing')).status,404)}));
test('web prototype and missing route',()=>check(createWeb(),async url=>{let r=await fetch(url);assert.equal(r.status,200);assert.match(await r.text(),/Nori/);assert.equal((await fetch(url+'/missing')).status,404)}));
