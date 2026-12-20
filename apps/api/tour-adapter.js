// Pure adapter; no network calls. Region labels must come from a verified code map.
export function normalizeTourItem(item,regionByCode){
 const type=['12','14'].includes(String(item.contenttypeid))?'place':String(item.contenttypeid)==='15'?'event':null;
 const date=v=>/^\d{8}$/.test(String(v??''))?String(v).replace(/^(....)(..)(..)$/,'$1-$2-$3'):null;
 const id=String(item.contentid??'').trim(),title=String(item.title??'').trim(),region=regionByCode[String(item.areacode)],updated=date(String(item.modifiedtime??'').slice(0,8)),start=date(item.eventstartdate),end=date(item.eventenddate);
 if(!type||!id||!title||!region||!updated||(type==='event'&&!start))throw new Error('Incomplete or unsupported TourAPI record');
 return {id:'tour-'+id,sourceId:id,type,title,region,updated,start,end,description:'',image:item.firstimage||null};
}
