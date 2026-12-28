// Local operator tool. Requires an explicitly disposable DB; no GraphQL write endpoint.
import { TourStagingRepository } from '../dist/tour-staging.js';
const [command,...args]=process.argv.slice(2);
const usage='Usage: node apps/team-api/scripts/review-team-tour.js list | show <sourceId> | draft <sourceId> <sourceRevision> "<English title>" | approve <sourceId> <reviewToken>';
if(!command || command==='--help'){console.log(usage);process.exit(0)}
const lengths={list:0,show:1,draft:3,approve:2};
if(!Object.hasOwn(lengths,command)||args.length!==lengths[command]){console.error(usage);process.exit(1)}
let repo;
try{
  repo=new TourStagingRepository();
  const result=command==='list'?await repo.list():command==='show'?await repo.show(args[0]):
    command==='draft'?await repo.saveDraft(...args):await repo.approveDraft(...args);
  console.log(JSON.stringify(result,null,2));
}catch(error){console.error(error.message);process.exitCode=1}
finally{await repo?.close()}
