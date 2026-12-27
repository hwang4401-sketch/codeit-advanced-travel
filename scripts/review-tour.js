// Local review utility. No API requests or public write endpoint.
import {existsSync} from 'node:fs';
import {openCatalog} from '../apps/api/repository.js';

const [command,id,revisionOrToken,titleEn,...extra]=process.argv.slice(2);
const usage='Usage: node scripts/review-tour.js list | show <id> | draft <id> <sourceRevision> "<English title>" | approve <id> <reviewToken> | location <id> | approve-location <id> <reviewToken>';
if (!command || command==='--help') {console.log(usage);process.exit(0)}
const valid = extra.length===0 && (
 (command==='list' && !id) ||
 (['show','location'].includes(command) && id && !revisionOrToken) ||
 (command==='draft' && id && revisionOrToken && titleEn) ||
 (['approve','approve-location'].includes(command) && id && revisionOrToken && !titleEn)
);
if (!valid) {console.error(usage);process.exit(1)}
const path='.cache/nori.db';
if (!existsSync(path)) {console.error('No local staging database. Collect authorized data first.');process.exit(1)}
const db=openCatalog(path);
try {
 const result=command==='list'?db.sourceAll():
  command==='show'?db.translationSource(id):
  command==='draft'?db.saveTranslation(id,{titleEn,expectedSourceRevision:revisionOrToken}):
  command==='location'?db.locationSource(id):
  command==='approve-location'?db.approveLocation(id,revisionOrToken):
  db.approveTranslation(id,revisionOrToken);
 console.log(JSON.stringify(result,null,2));
} catch(error) {console.error(error.message);process.exitCode=1}
finally {db.close()}
