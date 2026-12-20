import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {status} from '../../packages/shared/status.js';
import {fixtures,searchCatalog} from '../../packages/shared/catalog.js';
import {openCatalog} from '../../apps/api/repository.js';
export const createApi=()=>{const repo=openCatalog();repo.upsert(fixtures);const server=createServer((req,res)=>{const u=new URL(req.url,'http://localhost');let code=200,data;const p=u.searchParams;if(req.method!=='GET'){code=405;data={error:'Method not allowed'}}else if(u.pathname==='/health')data=status;else if(u.pathname==='/catalog'){const type=p.get('type')||'event',offset=Number(p.get('offset')||0);if(!['event','place'].includes(type)||!Number.isSafeInteger(offset)||offset<0){code=400;data={error:'Invalid query'}}else data=searchCatalog(repo.all(),{type,q:p.get('q')||'',region:p.get('region')||'',offset})}else if(u.pathname.startsWith('/catalog/')){data=repo.all().find(x=>x.id===u.pathname.slice(9));if(!data){code=404;data={error:'Not found'}}}else{code=404;data={error:'Not found'}}res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(data))});server.on('close',()=>repo.close());return server};
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)createApi().listen(4000,'127.0.0.1');
