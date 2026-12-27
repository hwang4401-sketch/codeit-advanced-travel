import {buildGuide,validDate} from './travel-guide.js';

export const INTERESTS = ['all','festival','exhibition','museum','event','place'];
export const REGIONS = ['Seoul','Busan','Daegu','Incheon','Gwangju','Daejeon','Ulsan','Sejong','Gyeonggi','Gangwon','Chungbuk','Chungnam','Jeonbuk','Jeonnam','Gyeongbuk','Gyeongnam','Jeju'];
const dayMs=86400000;
const dateMs=date=>Date.parse(date+'T00:00:00Z');
export function parseTravelQuery(params){
  const region=params.get('region') ?? '';
  const interest=params.get('interest') ?? 'all';
  const from=params.get('from'),to=params.get('to');
  if(!REGIONS.includes(region)||!INTERESTS.includes(interest)||!validDate(from)||!validDate(to)||from>to||(dateMs(to)-dateMs(from))/dayMs>=7) throw new Error('Invalid travel query');
  return {region,interest,from,to};
}
function matchesDate(item,{from,to}){
  return item.type==='place' || (validDate(item.start)&&validDate(item.end||item.start)&&(item.end||item.start)>=item.start&&item.start<=to&&(item.end||item.start)>=from);
}
export function recommendTravel(rows,query,locale='en'){
  const seen=new Set();
  return rows.filter(item=>{
    if(seen.has(item.id)||item.region!==query.region||!matchesDate(item,query))return false;
    seen.add(item.id);
    return true;
  }).map(item=>{
    const guide=buildGuide(item,locale);
    const matched=query.interest==='all'||query.interest===guide.category||query.interest===item.type;
    return {id:item.id,title:item.title,type:item.type,region:item.region,start:item.start??null,end:item.end??null,category:guide.category,summary:guide.summary,score:(matched?10:0)+(item.type==='event'?2:0),reasons:['region-match',...(matched&&query.interest!=='all'?['interest-match']:[]),...(item.type==='event'?['date-overlap']:[])],source:guide.source};
  }).filter(item=>query.interest==='all'||item.reasons.includes('interest-match'))
    .sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}
