// Bounded, explicit TourAPI 4.0 KorService2 client. No secrets are logged.
const BASE = 'https://apis.data.go.kr/B551011/KorService2';
const OPERATIONS = new Set(['searchFestival2', 'areaBasedList2', 'detailCommon2', 'detailIntro2', 'detailImage2', 'areaBasedSyncList2']);
export class TourApiError extends Error {
  constructor(message, code = 'source') { super(message); this.name = 'TourApiError'; this.code = code; }
}
export function createTourClient({serviceKey = process.env.TOUR_API_KEY, fetchImpl = fetch, allowNetwork = false, maxCalls = 3, timeoutMs = 8000} = {}) {
  let calls = 0;
  async function getPage(operation, parameters = {}) {
    if (!OPERATIONS.has(operation)) throw new TourApiError('Unsupported TourAPI operation', 'input');
    if (!serviceKey) throw new TourApiError('TOUR_API_KEY is not configured', 'credentials');
    if (!allowNetwork) throw new TourApiError('Explicit live mode required', 'permission');
    const pageNo = Number(parameters.pageNo ?? 1);
    const numOfRows = Number(parameters.numOfRows ?? 20);
    if (!Number.isInteger(pageNo) || pageNo < 1 || !Number.isInteger(numOfRows) || numOfRows < 1 || numOfRows > 100) throw new TourApiError('Invalid pagination', 'input');
    if (calls >= maxCalls) throw new TourApiError('TourAPI request budget reached', 'budget');
    const url = new URL(BASE + '/' + operation);
    for (const [key, value] of Object.entries({MobileOS:'ETC',MobileApp:'Nori',_type:'json',numOfRows,pageNo,...parameters})) {
      if (!['serviceKey'].includes(key) && value !== null && value !== undefined) url.searchParams.set(key, String(value));
    }
    url.searchParams.set('serviceKey', serviceKey);
    calls += 1;
    let response;
    try { response = await fetchImpl(url, {redirect:'error',signal: AbortSignal.timeout(timeoutMs)}); }
    catch { throw new TourApiError(operation + ' network/timeout error', 'network'); }
    if (!response.ok) throw new TourApiError(operation + ' HTTP ' + response.status, response.status === 429 ? 'quota' : 'http');
    let data;
    try { data = await response.json(); }
    catch { throw new TourApiError(operation + ' non-JSON response', 'format'); }
    const header = data?.response?.header;
    if (header?.resultCode !== '0000') throw new TourApiError(operation + ' API result ' + String(header?.resultCode ?? 'unknown'), 'api');
    const body = data.response?.body;
    const totalCount = Number(body?.totalCount);
    const item = body?.items?.item;
    const items = Array.isArray(item) ? item : item ? [item] : [];
    if (body?.totalCount == null || !Number.isSafeInteger(totalCount) || totalCount < 0 || items.some(x=>!x || typeof x !== 'object' || Array.isArray(x)) || (totalCount > 0 && pageNo <= Math.ceil(totalCount/numOfRows) && items.length === 0)) throw new TourApiError(operation + ' invalid response body', 'format');
    return {items,totalCount,pageNo,numOfRows};
  }
  return {getPage, get callCount() { return calls; }};
}
