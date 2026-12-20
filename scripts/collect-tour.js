import {createTourClient} from '../apps/api/tour-client.js';
import {collectPreview} from '../apps/api/tour-import.js';
import {openCatalog} from '../apps/api/repository.js';
import {mkdirSync} from 'node:fs';
const args = new Set(process.argv.slice(2));
if (args.has('--apply') && !args.has('--live')) throw new Error('--apply requires --live');
if (!args.has('--live')) {
  console.log('No network request made. Set TOUR_API_KEY locally and run --live (3 requests max). Add --apply for local raw staging.');
  process.exit(0);
}
const client = createTourClient({allowNetwork:true,maxCalls:3});
let db;
try {
  if (args.has('--apply')) { mkdirSync('.cache',{recursive:true}); db=openCatalog('.cache/nori.db'); }
  const result=await collectPreview(client,{pageLimit:1,rowsPerPage:20,onBatch:db ? rows=>db.upsertSource(rows) : null});
  console.log(JSON.stringify({...result,stagingOnly:Boolean(db),sourceCount:db?.sourceCount()}));
} finally { db?.close(); }
