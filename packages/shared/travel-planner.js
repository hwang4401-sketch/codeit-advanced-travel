import {validateTourPoint,haversineKm} from './geo.js';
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
    return {id:item.id,title:item.title,type:item.type,region:item.region,start:item.start??null,end:item.end??null,category:guide.category,summary:guide.summary,score:(matched?10:0)+(item.type==='event'?2:0),reasons:['region-match',...(matched&&query.interest!=='all'?['interest-match']:[]),...(item.type==='event'?['date-overlap']:[])],source:guide.source,coordinates:item.coordinateSource==='reviewed-tourapi'?validateTourPoint(item.coordinates):null,coordinateSource:item.coordinateSource==='reviewed-tourapi'&&validateTourPoint(item.coordinates)?'reviewed-tourapi':null};
  }).filter(item=>query.interest==='all'||item.reasons.includes('interest-match'))
    .sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}

// Fictional points in a unitless demo grid. Never expose as real map coordinates.
const samplePoints=Object.freeze({'demo-1':[0,0],'demo-2':[0,0],'demo-3':[2,1]});
const pointFor=item=>item.source==='sample' && Object.hasOwn(samplePoints,item.id) ? samplePoints[item.id] : null;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function orderSampleStops(items){
  if(items.length<2)return {stops:items,method:'not-needed',distanceUnits:null};
  if(!items.every(item=>pointFor(item)))return {stops:items,method:'no-coordinates',distanceUnits:null};
  // Anchor the first scheduled item, then greedily select the nearest remaining point.
  const stops=[items[0]],remaining=items.slice(1);
  let total=0;
  while(remaining.length){
    const last=pointFor(stops.at(-1));
    remaining.sort((a,b)=>distance(last,pointFor(a))-distance(last,pointFor(b))||a.id.localeCompare(b.id));
    const next=remaining.shift();total+=distance(last,pointFor(next));stops.push(next);
  }
  return {stops,method:'sample-nearest-neighbor',distanceUnits:Math.round(total*10)/10};
}
export function orderTravelStops(items){
  if(items.length<2 || items.every(item=>item.source==='sample'))return orderSampleStops(items);
  if(!items.every(item=>item.source==='reviewed-source'&&item.coordinateSource==='reviewed-tourapi'&&validateTourPoint(item.coordinates)))return {stops:items,method:'no-coordinates',distanceUnits:null,distanceKm:null};
  const stops=[items[0]],remaining=items.slice(1);
  let total=0;
  while(remaining.length){
    const last=stops.at(-1).coordinates;
    remaining.sort((a,b)=>haversineKm(last,a.coordinates)-haversineKm(last,b.coordinates)||a.id.localeCompare(b.id));
    const next=remaining.shift();total+=haversineKm(last,next.coordinates);stops.push(next);
  }
  return {stops,method:'reviewed-straight-line',distanceUnits:null,distanceKm:Math.round(total*10)/10};
}
export function buildItinerary(items,query){
  const days=[];
  for(let ms=dateMs(query.from);ms<=dateMs(query.to);ms+=dayMs)days.push({date:new Date(ms).toISOString().slice(0,10),items:[]});
  const unassigned=[];
  const seen=new Set();
  // Events with the narrowest availability are assigned first.
  const sorted=[...items].sort((a,b)=>{
    if(a.type!==b.type)return a.type==='event'?-1:1;
    if(a.type==='event')return dateMs(a.end||a.start)-dateMs(b.end||b.start)||b.score-a.score||a.id.localeCompare(b.id);
    return b.score-a.score||a.id.localeCompare(b.id);
  });
  for(const item of sorted){
    if(seen.has(item.id))continue;
    seen.add(item.id);
    const eligible=days.filter(day=>day.items.length<3&&(item.type==='place'||(item.start<=day.date&&(item.end||item.start)>=day.date)));
    eligible.sort((a,b)=>a.items.length-b.items.length||a.date.localeCompare(b.date));
    if(eligible.length)eligible[0].items.push(item);else unassigned.push(item.id);
  }
  return {days:days.map(day=>({date:day.date,...orderTravelStops(day.items)})),unassigned,mode:'local-illustrative',maxStopsPerDay:3};
}
