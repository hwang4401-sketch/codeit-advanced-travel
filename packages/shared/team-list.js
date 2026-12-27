import { validDate } from './travel-guide.js';
import { createTeamDetailReader } from './team-detail.js';

export const teamRegions = Object.freeze({
  Seoul:'1',Incheon:'2',Daejeon:'3',Daegu:'4',Gwangju:'5',Busan:'6',Ulsan:'7',Sejong:'8',
  Gyeonggi:'31',Gangwon:'32',Chungbuk:'33',Chungnam:'34',Gyeongbuk:'35',Gyeongnam:'36',Jeonbuk:'37',Jeonnam:'38',Jeju:'39',
});
const queries = {
  event: {
    field:'events',
    query:`query PreviewEvents($search:String,$areaCode:String,$periodFrom:String,$periodTo:String,$limit:Int,$cursor:String) {
      events(search:$search,areaCode:$areaCode,periodFrom:$periodFrom,periodTo:$periodTo,limit:$limit,cursor:$cursor) {
        items { id titleKo titleEn regionEn startDate endDate isOngoing } nextCursor
      }
    }`,
  },
  place: {
    field:'places',
    query:`query PreviewPlaces($search:String,$areaCode:String,$limit:Int,$cursor:String) {
      places(search:$search,areaCode:$areaCode,limit:$limit,cursor:$cursor) {
        items { id titleKo titleEn regionEn } nextCursor
      }
    }`,
  },
};
const idPattern=/^[A-Za-z0-9_-]{1,80}$/;
const cursorPattern=/^[1-9][0-9]{0,4}\.[A-Za-z0-9_-]{16}$/;
const text=value=>typeof value==='string' && value.trim()?value.trim():null;

// Explicitly local preview; never auto-connect to a production or external URL.
export function localPreviewEndpoint(endpoint) {
  let url;
  try { url=new URL(endpoint); } catch { throw new Error('Invalid preview endpoint'); }
  if (url.protocol!=='http:' || !['localhost','127.0.0.1','[::1]'].includes(url.hostname) ||
    !url.port || url.pathname!=='/api/graphql' || url.search || url.hash || url.username || url.password) {
    throw new Error('Only an explicit loopback GraphQL preview endpoint is allowed');
  }
  return url.href;
}
export function catalogMode(env) {
  const mode=env.NORI_CATALOG_MODE ?? 'local';
  if(mode!=='local' && mode!=='team-preview') throw new Error('Unknown catalog mode');
  return mode;
}
export function createPreviewReader({endpoint,fetchImpl=fetch}) {
  const url=localPreviewEndpoint(endpoint);
  const readDetail=createTeamDetailReader({endpoint:url,profile:'string-id',fetchImpl});
  return {
    async list({type, locale='ko', q='', region='', from='', to='', cursor='', limit=12}) {
      if(!Object.hasOwn(queries,type) || !['ko','en'].includes(locale) || typeof q!=='string' || q.length>100 ||
         (region && !Object.hasOwn(teamRegions,region)) || !Number.isSafeInteger(limit) || limit<1 || limit>50 ||
         (cursor && !cursorPattern.test(cursor)) || (type==='place' && (from||to)) ||
         (from && !validDate(from)) || (to && !validDate(to)) || (from && to && from>to)) throw new Error('Invalid preview filters');
      const selected=queries[type];
      const variables={search:q.trim()||null,areaCode:region?teamRegions[region]:null,limit,cursor:cursor||null,
        ...(type==='event'?{periodFrom:from||null,periodTo:to||null}:{})};
      const response=await fetchImpl(url,{
        method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:selected.query,variables}),
        cache:'no-store',redirect:'error',signal:AbortSignal.timeout(2500),
      });
      if(!response.ok) throw new Error('Preview catalog unavailable');
      const body=await response.json();
      const page=body?.data?.[selected.field];
      if(body?.errors?.length || !page || !Array.isArray(page.items) || page.items.length>limit ||
        (page.nextCursor!==null && (typeof page.nextCursor!=='string' || !cursorPattern.test(page.nextCursor) || page.nextCursor===cursor))) throw new Error('Preview list contract error');
      const seen=new Set();
      const items=page.items.map(row=>{
        if(!row || typeof row.id!=='string' || !idPattern.test(row.id) || seen.has(row.id) || !text(row.titleKo) || !text(row.titleEn)) throw new Error('Invalid preview record');
        seen.add(row.id);
        const start=type==='event'?row.startDate:null;
        const end=type==='event'?(row.endDate??start):null;
        if(type==='event' && (!validDate(start)||!validDate(end)||end<start||typeof row.isOngoing!=='boolean')) throw new Error('Invalid preview event');
        return {id:row.id,type,title:locale==='ko'?row.titleKo:row.titleEn,region:text(row.regionEn),start,end,
          isOngoing:type==='event'?row.isOngoing:null};
      });
      return {mode:'team-preview',items,nextCursor:page.nextCursor};
    },
    async detail(id,locale='ko') {
      const item=await readDetail(id,locale);
      return item?{...item,id:item.contentId,mode:'team-preview'}:null;
    },
  };
}
