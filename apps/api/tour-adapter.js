// Normalize Korean TourAPI records into a staging model; never label Korean titles as translated.
const REGIONS = new Map(Object.entries({
  '서울특별시':'Seoul','부산광역시':'Busan','대구광역시':'Daegu','인천광역시':'Incheon',
  '광주광역시':'Gwangju','대전광역시':'Daejeon','울산광역시':'Ulsan','세종특별자치시':'Sejong',
  '경기도':'Gyeonggi','강원특별자치도':'Gangwon','강원도':'Gangwon','충청북도':'Chungbuk',
  '충청남도':'Chungnam','전북특별자치도':'Jeonbuk','전라북도':'Jeonbuk','전라남도':'Jeonnam',
  '경상북도':'Gyeongbuk','경상남도':'Gyeongnam','제주특별자치도':'Jeju','제주도':'Jeju'
}));
function parseDate(value) {
  const raw = String(value ?? '').slice(0, 8);
  if (!/^\d{8}$/.test(raw)) return null;
  const date = raw.replace(/^(....)(..)(..)$/, '$1-$2-$3');
  return Number.isNaN(Date.parse(date + 'T00:00:00Z')) ? null : date;
}
export function normalizeTourItem(item, regionByCode = {}, typeHint = null) {
  const contentType = String(item.contenttypeid ?? '');
  const type = ['12','14'].includes(contentType) ? 'place' : contentType === '15' ? 'event' : typeHint;
  const sourceId = String(item.contentid ?? '').trim();
  const titleKo = String(item.title ?? '').trim();
  const addressKo = String(item.addr1 ?? '').trim();
  const firstWord = addressKo.split(/\s+/)[0];
  const region = regionByCode[String(item.areacode)] ?? REGIONS.get(firstWord);
  const updated = parseDate(item.modifiedtime ?? item.createdtime);
  const start = parseDate(item.eventstartdate);
  const end = parseDate(item.eventenddate) ?? start;
  if (!['place','event'].includes(type) || !/^\d+$/.test(sourceId) || !titleKo || !region || !updated || (type === 'event' && (!start || end < start))) {
    throw new Error('Incomplete or unsupported TourAPI record');
  }
  return {id:'tour-' + sourceId, sourceId, type, title:titleKo, titleKo, addressKo, region, updated, start, end, description:'', image:item.firstimage || null, translationStatus:'pending'};
}
