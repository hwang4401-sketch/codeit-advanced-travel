import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
export const createWeb = () => createServer((req,res)=>{ const ok=req.method==='GET' && req.url==='/'; res.writeHead(ok?200:404,{'content-type':'text/html; charset=utf-8'}); res.end(ok?'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nori prototype</title><main><h1>Nori</h1><p>Explore Korea — development prototype.</p></main></html>':'Not found'); });
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) createWeb().listen(3000,'127.0.0.1');
