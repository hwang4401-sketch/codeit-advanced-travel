// Source-grounded, deterministic enrichment; no external provider.
const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
};
export { validDate };

function text(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}
function excerpt(value) {
  const source = text(value);
  if (!source) return null;
  const normalized = source.replace(/\s+/g,' ');
  const chars = Array.from(normalized);
  return chars.length <= 180 ? normalized : chars.slice(0,179).join('') + '…';
}
const sampleCategories = Object.freeze({'demo-1':'festival','demo-2':'exhibition','demo-3':'museum'});
const cultureTips = {
  festival: {ko:'빛을 이용한 축제라면 야간 관람 가능 시간과 사진 촬영 규정을 주최 측에 확인하세요. 혼잡한 곳에서는 다른 관람객의 통행을 배려해 주세요.',en:'For light-themed festivals, check evening access and photography rules with the organizer. Leave space for other visitors in crowded areas.'},
  exhibition: {ko:'전시 관람 시 작품 촬영과 음식물 반입 가능 여부를 먼저 확인하세요. 외국어 안내가 있는지도 문의해 보세요.',en:'Before visiting an exhibition, check photography and food policies. Ask whether foreign-language information is available.'},
  museum: {ko:'박물관에서는 전시품을 만지기 전에 허용 여부를 확인하고 조용히 관람하세요. 다국어 안내나 해설의 제공 여부는 방문 전에 확인해 주세요.',en:'Check whether exhibits may be touched and keep noise low in museums. Confirm multilingual guides or interpretation before your visit.'}
};
export function buildGuide(item, locale='en') {
  const category=Object.hasOwn(sampleCategories,item.id) ? sampleCategories[item.id] : (item.type === 'event' ? 'event' : 'place');
  const start = validDate(item.start) ? item.start : null;
  const end = validDate(item.end) && start && item.end >= start ? item.end : null;
  return {
    method: 'source-excerpt-v1',
    summary: excerpt(item.description),
    category,
    culturalContext: cultureTips[category]?.[locale==='ko'?'ko':'en'] ?? null,
    cultureContextKind: cultureTips[category] ? 'general-visitor-guidance' : null,
    period: start ? { start, end } : null,
    region: text(item.region),
    address: text(item.address),
    openingHours: text(item.openingHours),
    admission: text(item.admission),
    closed: text(item.closed),
    source: item.mode === 'team-catalog' ? 'team-catalog' : item.id?.startsWith('demo-') ? 'sample' : 'reviewed-source',
  };
}
