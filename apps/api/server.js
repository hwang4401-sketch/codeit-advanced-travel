import {parseTravelQuery,recommendTravel,buildItinerary} from '../../packages/shared/travel-planner.js';
import {buildGuide} from '../../packages/shared/travel-guide.js';
import {createServer} from 'node:http';
import {existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {status} from '../../packages/shared/status.js';
import {fixtures,searchCatalog,localizeCatalogItem} from '../../packages/shared/catalog.js';
import {openCatalog} from '../../apps/api/repository.js';
export const createApi=({catalogPath=':memory:',includeReviewedTour=false}={})=>{const repo=openCatalog(includeReviewedTour?catalogPath:':memory:');if(!includeReviewedTour)repo.upsert(fixtures);const rows=()=>includeReviewedTour?repo.reviewedTourAll():repo.all();const server=createServer((req,res)=>{const u=new URL(req.url,'http://localhost');let code=200,data;const p=u.searchParams;const locale=p.get('lang')==='ko'?'ko':'en';const withSampleTranslations=(item)=>{const sample=fixtures.find(x=>x.id===item.id);return sample?{...item,titleKo:sample.titleKo,descriptionKo:sample.descriptionKo}:item};const sampleLocale=(item)=>{const record=localizeCatalogItem(withSampleTranslations(item),locale);return {...record,guide:buildGuide(record,locale)}};if(req.method!=='GET'){code=405;data={error:'Method not allowed'}}else if(u.pathname==='/health')data=status;else if(u.pathname==='/itinerary'){try{const query=parseTravelQuery(p);const items=recommendTravel(rows().map(sampleLocale),query,locale);data={query,items,...buildItinerary(items,query),mode:includeReviewedTour?'reviewed-source':'local-illustrative'}}catch{code=400;data={error:'Invalid travel query'}}}else if(u.pathname==='/recommendations'){try{const query=parseTravelQuery(p);data={query,items:recommendTravel(rows().map(sampleLocale),query,locale),mode:'local-rules'}}catch{code=400;data={error:'Invalid travel query'}}}else if(u.pathname==='/catalog'){const type=p.get('type')||'event',offset=Number(p.get('offset')||0);if(!['event','place'].includes(type)||!Number.isSafeInteger(offset)||offset<0){code=400;data={error:'Invalid query'}}else {const found=searchCatalog(rows().map(withSampleTranslations),{type,q:p.get('q')||'',region:p.get('region')||'',offset});data={...found,items:found.items.map(sampleLocale),mode:includeReviewedTour?'reviewed-source':'local-illustrative'}}}else if(u.pathname.startsWith('/catalog/')){data=rows().find(x=>x.id===u.pathname.slice(9));if(!data){code=404;data={error:'Not found'}}else data=sampleLocale(data)}else{code=404;data={error:'Not found'}}res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(data))});server.on('close',()=>repo.close());return server};
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);
 if(args.length && !(args.length===1 && args[0]==='--reviewed'))throw new Error('Usage: node apps/api/server.js [--reviewed]');
 const reviewed=args[0]==='--reviewed';
 const catalogPath='.cache/nori.db';
 if(reviewed&&!existsSync(catalogPath))throw new Error('No local staging database; collect and review authorized data first');
 createApi({catalogPath,includeReviewedTour:reviewed}).listen(4000,'127.0.0.1');
}
