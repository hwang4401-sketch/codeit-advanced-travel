import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { status } from '../../packages/shared/status.js';
export const createApi = () => createServer((req,res)=>{ const ok=req.method==='GET' && req.url==='/health'; res.writeHead(ok?200:404,{'content-type':'application/json'}); res.end(JSON.stringify(ok?status:{error:'Not found'})); });
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) createApi().listen(4000,'127.0.0.1');
