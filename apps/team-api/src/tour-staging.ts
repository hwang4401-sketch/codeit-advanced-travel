import { createHash, randomUUID } from 'node:crypto';
import { createDb } from './catalog.js';
import { databaseConfig } from './runtime-config.js';

type Env = Record<string,string|undefined>;
type Db = ReturnType<typeof createDb>;
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export interface PreparedTourSource {
  sourceId:string; type:'event'|'place'; sourceContentTypeId:number;
  titleKo:string; areaCode:string; address:string|null; start:string|null; end:string|null;
  sourceModifiedAt:string; rawJson:string;
}
const regions=new Set(['1','2','3','4','5','6','7','8','31','32','33','34','35','36','37','38','39']);
const rawKeys=new Set(['contentid','contenttypeid','title','addr1','addr2','areacode','modifiedtime','createdtime',
  'eventstartdate','eventenddate','firstimage','firstimage2','cpyrhtDivCd','mapx','mapy','overview']);
const idOk=(id:unknown):id is string=>typeof id==='string' && /^[1-9][0-9]{0,63}$/.test(id);
const dateOk=(s:unknown):s is string=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const dateValue=(s:string|null)=>s===null?null:new Date(s+'T00:00:00Z');
const invalid=()=>new Error('Invalid staged TourAPI data');
const contentId=(id:string)=>'tour-'+id;

export function guardLocalTourWrite(env:Env) {
  if(env.NORI_DISPOSABLE_DB!=='yes' || (env.NORI_RUNTIME_MODE && env.NORI_RUNTIME_MODE!=='local-preview')) {
    throw new Error('Tour staging requires an explicitly disposable local preview database');
  }
  const url=new URL(databaseConfig(env).url);
  if(url.hostname!=='127.0.0.1' || url.username!=='nori_preview' || !url.port || url.search || url.hash || url.password) {
    throw new Error('Tour staging requires the dedicated loopback preview connection');
  }
}
function validated(row:PreparedTourSource) {
  if(!row || !idOk(row.sourceId) || !['event','place'].includes(row.type) ||
    !(row.type==='event'?row.sourceContentTypeId===15:[12,14].includes(row.sourceContentTypeId)) ||
    typeof row.titleKo!=='string' || !row.titleKo.trim() || row.titleKo!==row.titleKo.trim() || row.titleKo.length>500 ||
    !regions.has(row.areaCode) || !(row.address===null || (typeof row.address==='string' && row.address.length<=2000)) ||
    !(row.type==='event' ? dateOk(row.start)&&dateOk(row.end)&&row.start<=row.end : row.start===null&&row.end===null) ||
    typeof row.sourceModifiedAt!=='string' || !/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d)?$/.test(row.sourceModifiedAt) ||
    !dateOk(row.sourceModifiedAt.slice(0,10)) || typeof row.rawJson!=='string' || Buffer.byteLength(row.rawJson)>32768)throw invalid();
  let raw:Record<string,unknown>;
  try {raw=JSON.parse(row.rawJson);}catch{throw invalid();}
  if(!raw || typeof raw!=='object' || Array.isArray(raw) ||
    Object.entries(raw).some(([k,v])=>!rawKeys.has(k) || !(v===null||typeof v==='string'||(typeof v==='number'&&Number.isFinite(v)))) ||
    String(raw.contentid??'').trim()!==row.sourceId || typeof raw.title!=='string' || raw.title.trim()!==row.titleKo ||
    (String(raw.contenttypeid??'').trim() && String(raw.contenttypeid).trim()!==String(row.sourceContentTypeId)) ||
    (String(raw.areacode??'').trim() && String(raw.areacode).trim()!==row.areaCode) ||
    (String(raw.addr1??'').trim()||null)!==row.address)throw invalid();
  const sourceRevision=createHash('sha256').update(JSON.stringify([row.sourceId,row.type,row.sourceContentTypeId,row.titleKo,
    row.areaCode,row.address,row.start,row.end,row.sourceModifiedAt,row.rawJson])).digest('hex');
  return {...row,sourceRevision};
}
function privateContent(row:PreparedTourSource) {
  return {
    category:row.type==='event'?'Event' as const:'Place' as const,sourceContentTypeId:row.sourceContentTypeId,
    titleKo:row.titleKo,titleEn:null,areaCode:row.areaCode,address:row.address,startDate:dateValue(row.start),endDate:dateValue(row.end),
    isPrivate:true,representativeImageUrl:null,latitude:null,longitude:null,overviewKo:null,overviewEn:null,
    usageHoursKo:null,usageHoursEn:null,feeKo:null,feeEn:null,closedDaysKo:null,closedDaysEn:null,homepageUrl:null,
  };
}
async function sourceFor(tx:Tx,id:string) {
  if(!idOk(id))throw invalid();
  const source=await tx.orm.public.TourSource.where({sourceId:id}).forUpdate().first();
  if(!source || source.contentId!==contentId(id))throw new Error('Unknown local TourAPI source');
  return source;
}
// Operator-only local staging; not wired to Nest controllers/resolvers or a scheduler.
export class TourStagingRepository {
  private readonly db:Db;
  constructor() { guardLocalTourWrite(process.env); this.db=createDb(); }
  async close() { await this.db.close(); }
  async stageBatch(rows:PreparedTourSource[]) {
    if(!Array.isArray(rows)||rows.length>300)throw invalid();
    const prepared=rows.map(validated).sort((a,b)=>a.sourceId.localeCompare(b.sourceId));
    if(new Set(prepared.map(r=>r.sourceId)).size!==prepared.length)throw invalid();
    return this.db.transaction(async tx=>{
      const result={created:0,updated:0,unchanged:0,stale:0};
      for(const row of prepared) {
        const prior=await tx.orm.public.TourSource.where({sourceId:row.sourceId}).forUpdate().first();
        const id=contentId(row.sourceId);
        if(!prior) {
          // Create, never upsert, so an unrelated Content ID collision fails the whole batch.
          await tx.orm.public.Content.create({id,...privateContent(row)});
          await tx.orm.public.TourSource.create({sourceId:row.sourceId,contentId:id,sourceModifiedAt:row.sourceModifiedAt,
            sourceRevision:row.sourceRevision,rawJson:row.rawJson,reviewStatus:'Pending',titleEnDraft:null,reviewToken:null});
          result.created++; continue;
        }
        if(prior.contentId!==id)throw new Error('TourAPI ownership mismatch');
        if(prior.sourceModifiedAt>row.sourceModifiedAt){result.stale++;continue;}
        if(prior.sourceRevision===row.sourceRevision){result.unchanged++;continue;}
        const hidden=await tx.orm.public.Content.where({id}).update(privateContent(row));
        if(!hidden)throw new Error('TourAPI content missing');
        await tx.orm.public.TourSource.where({sourceId:row.sourceId}).update({sourceModifiedAt:row.sourceModifiedAt,
          sourceRevision:row.sourceRevision,rawJson:row.rawJson,titleEnDraft:null,reviewToken:null,reviewStatus:'Pending'});
        result.updated++;
      }
      return result;
    });
  }
  async list() {
    return this.db.orm.public.TourSource.select('sourceId','contentId','sourceModifiedAt','sourceRevision','reviewStatus')
      .orderBy(s=>s.sourceId.asc()).limit(300).all();
  }
  async show(id:string) {
    return this.db.transaction(async tx=>{
      const source=await sourceFor(tx,id);
      const content=await tx.orm.public.Content.where({id:source.contentId}).first();
      if(!content)throw new Error('TourAPI content missing');
      return {source,content};
    });
  }
  async saveDraft(id:string,expectedRevision:string,titleEn:string) {
    if(typeof titleEn!=='string'||!titleEn.trim()||titleEn.trim().length>500||!/[A-Za-z]/.test(titleEn))throw new Error('A non-empty English title is required');
    return this.db.transaction(async tx=>{
      const source=await sourceFor(tx,id);
      if(source.sourceRevision!==expectedRevision)throw new Error('Source changed; refresh before translating');
      if(!await tx.orm.public.Content.where({id:source.contentId}).update({isPrivate:true,titleEn:null}))throw new Error('TourAPI content missing');
      return tx.orm.public.TourSource.where({sourceId:id}).update({titleEnDraft:titleEn.trim(),reviewToken:randomUUID(),reviewStatus:'Draft'});
    });
  }
  async approveDraft(id:string,token:string) {
    return this.db.transaction(async tx=>{
      const source=await sourceFor(tx,id);
      if(source.reviewStatus!=='Draft'||!source.reviewToken||source.reviewToken!==token||!source.titleEnDraft?.trim()) {
        throw new Error('Translation or source changed; review again');
      }
      if(await tx.orm.public.ContentImage.where({contentId:source.contentId}).first())throw new Error('Images require separate rights review');
      if(!await tx.orm.public.Content.where({id:source.contentId}).update({titleEn:source.titleEnDraft,isPrivate:false}))throw new Error('TourAPI content missing');
      return tx.orm.public.TourSource.where({sourceId:id}).update({reviewStatus:'Approved',reviewToken:null});
    });
  }
}
