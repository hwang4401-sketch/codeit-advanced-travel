// Local candidate adapter. Only listed TourAPI source fields are retained.
import { normalizeTourItem } from '../../api/tour-adapter.js';
import { collectPreview } from '../../api/tour-import.js';
import { teamRegions } from '../../../packages/shared/team-list.js';
const byCode = Object.fromEntries(Object.entries(teamRegions).map(([name,code])=>[code,name]));
const rawFields = ['contentid','contenttypeid','title','addr1','addr2','areacode','modifiedtime','createdtime',
  'eventstartdate','eventenddate','firstimage','firstimage2','cpyrhtDivCd','mapx','mapy','overview'];
const invalid = () => new Error('Invalid team TourAPI source');
function rawSnapshot(item) {
  const raw={};
  for(const key of rawFields) if(Object.hasOwn(item,key)){
    const value=item[key];
    if(value!==null && typeof value!=='string' && !(typeof value==='number' && Number.isFinite(value))) throw invalid();
    raw[key]=value;
  }
  const rawJson=JSON.stringify(raw);
  if(Buffer.byteLength(rawJson)>32768)throw invalid();
  return rawJson;
}
export function normalizeTeamTourItem(item,task) {
  if(!item || typeof item!=='object' || Array.isArray(item) || typeof item.title!=='string' ||
    (typeof item.contentid==='number' && !Number.isSafeInteger(item.contentid)))throw invalid();
  const expected=task.operation==='searchFestival2' ? '15' :
    task.operation==='areaBasedList2' && ['12','14'].includes(task.params.contentTypeId) ? task.params.contentTypeId : null;
  if(!expected)throw invalid();
  const reported=String(item.contenttypeid??'').trim();
  if(reported && reported!==expected)throw invalid();
  const area=String(item.areacode??'').trim();
  if(area && !Object.hasOwn(byCode,area))throw invalid();
  const canonical={...item,contenttypeid:expected,areacode:area};
  const normalized=normalizeTourItem(canonical,byCode,task.typeHint);
  if(!/^[1-9][0-9]{0,63}$/.test(normalized.sourceId)||normalized.titleKo.length>500||normalized.addressKo.length>2000)throw invalid();
  if(area) {
    let addressRegion;
    try {addressRegion=normalizeTourItem(canonical,{},task.typeHint).region;} catch {}
    if(addressRegion && addressRegion!==byCode[area])throw invalid();
  }
  const areaCode=teamRegions[normalized.region];
  if(!areaCode)throw invalid();
  return {sourceId:normalized.sourceId,type:normalized.type,sourceContentTypeId:Number(expected),titleKo:normalized.titleKo,
    areaCode,address:normalized.addressKo||null,start:normalized.type==='event'?normalized.start:null,
    end:normalized.type==='event'?normalized.end:null,sourceModifiedAt:normalized.sourceModifiedAt,rawJson:rawSnapshot(item)};
}
export function selectTeamDuplicate(prior,row) {
  if(prior.sourceModifiedAt===row.sourceModifiedAt && JSON.stringify(prior)!==JSON.stringify(row)) {
    throw new Error('Conflicting TourAPI records at the same source version');
  }
  return row.sourceModifiedAt>prior.sourceModifiedAt?row:prior;
}
// No implicit network transport: the caller must provide the existing bounded client explicitly.
export async function collectTeamPreview(client,repository,{today,pageLimit=1,rowsPerPage=20}={}) {
  let writes={created:0,updated:0,unchanged:0,stale:0};
  const result=await collectPreview(client,{today,pageLimit,rowsPerPage,includeEnded:true,normalizeItem:normalizeTeamTourItem,
    chooseDuplicate:selectTeamDuplicate,onBatch:repository?async rows=>{writes=await repository.stageBatch(rows)}:null});
  return {...result,writes};
}
