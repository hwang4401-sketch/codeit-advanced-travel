import {test} from 'node:test';import assert from 'node:assert/strict';import {createApi} from '../apps/api/server.js';import {createWeb} from '../apps/web/server.js';import {eventStatus,searchCatalog,fixtures,localizeCatalogItem} from '../packages/shared/catalog.js';
async function check(server,fn){await new Promise(r=>server.listen(0,'127.0.0.1',r));try{await fn('http://127.0.0.1:'+server.address().port)}finally{await new Promise(r=>server.close(r))}}
test('KST date boundary and sorting',()=>{assert.equal(eventStatus(fixtures[0],'2026-12-31'),'ongoing');assert.equal(eventStatus(fixtures[0],'2027-01-01'),'ended');assert.equal(searchCatalog(fixtures,{today:'2026-12-21'}).items[0].id,'demo-1')});
test('API and web integration',()=>check(createApi(),async api=>{assert.equal((await fetch(api+'/health')).status,200);assert.equal((await (await fetch(api+'/catalog?q=Lantern')).json()).total,1);assert.equal((await fetch(api+'/catalog?offset=-1')).status,400);assert.equal((await fetch(api+'/catalog/missing')).status,404);await check(createWeb({apiBase:api}),async web=>{assert.match(await(await fetch(web)).text(),/Sample Lantern/);assert.match(await(await fetch(web+'/?q=nonexistent')).text(),/No results/);assert.match(await(await fetch(web+'/detail/demo-1')).text(),/Illustrative event/);assert.equal((await fetch(web+'/detail/missing')).status,404)})}));
test('catalog supports Korean and English sample content without altering canonical records',()=>check(createApi(),async api=>{const ko=await(await fetch(api+'/catalog?lang=ko&q=%EC%98%88%EC%8B%9C')).json();assert.ok(ko.total>=2);assert.match(ko.items[0].title,/예시/);const en=await(await fetch(api+'/catalog/demo-1?lang=en')).json();assert.equal(en.title,'Sample Lantern Festival');const detail=await(await fetch(api+'/catalog/demo-1?lang=ko')).json();assert.equal(detail.title,'예시 등불 축제');assert.equal((await(await fetch(api+'/catalog?lang=xx&q=Lantern')).json()).total,1)}));
test('Korean region keyword works in either language and untranslated records retain source text',()=>check(createApi(),async api=>{
 const ko=await(await fetch(api+'/catalog?lang=ko&q='+encodeURIComponent('서울'))).json();
 assert.deepEqual(ko.items.map(x=>x.id),['demo-1']);
 assert.equal(ko.items[0].region,'Seoul');
 assert.equal(ko.items[0].titleKo,undefined);
 const en=await(await fetch(api+'/catalog?lang=en&q='+encodeURIComponent('부산'))).json();
 assert.equal(en.items[0].title,'Sample Winter Exhibition');
}));

test('localization preserves untranslated records',()=>{const record={id:'source-1',title:'Original',description:'Source description',region:'Seoul'};assert.deepEqual(localizeCatalogItem(record,'ko'),record);assert.deepEqual(localizeCatalogItem(record,'en'),record)});
