import { buildGuide, validDate } from '../../packages/shared/travel-guide.js';
import { validateTourPoint } from '../../packages/shared/geo.js';

// Explicit candidate contracts. Do not auto-detect or retry against another schema.
const profiles = {
  'string-id': {
    query: `query TeamDetail($id: String!) {
      content(id: $id) {
        id category titleKo titleEn overviewKo overviewEn regionEn address
        usageHoursKo usageHoursEn feeKo feeEn closedDaysKo closedDaysEn homepageUrl
        latitude longitude startDate endDate isPrivate
        images { id imageUrl thumbnailUrl publicNuriType sortOrder }
      }
    }`,
    id: value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value) ? value : null,
  },
  'integer-id': {
    query: `query TeamDetail($id: Int!) {
      content(id: $id) {
        id category titleKo titleEn overviewKo overviewEn regionKo regionEn addressKo
        useTimeKo useFeeKo restDateKo homepage latitude longitude startDate endDate
      }
    }`,
    id: value => /^(0|[1-9][0-9]{0,9})$/.test(String(value)) && Number(value) > 0 && Number(value) <= 2147483647 ? Number(value) : null,
  },
};
const str = value => typeof value === 'string' && value.trim() ? value.trim() : null;
const safeUrl = value => {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null; }
  catch { return null; }
};
const date = value => validDate(value) ? value : null;
const types = new Set(['Type1', 'Type2', 'Type3', 'Type4', 'Unknown']);

function contract(profile) {
  if (!Object.hasOwn(profiles, profile)) throw new Error('Explicit team contract profile required');
  return profiles[profile];
}

// Read-only projection: preserve original and translated values, never invent missing fields.
export function projectTeamDetail(raw, { profile, id, locale = 'ko' }) {
  const expected = contract(profile).id(id);
  if (expected === null) throw new Error('Invalid team content ID');
  if (raw === null) return null;
  if (!raw || raw.id !== expected) throw new Error('Team detail identity mismatch');
  const modern = profile === 'string-id';
  if (modern && typeof raw.isPrivate !== 'boolean') throw new Error('Missing visibility field');
  if (modern && raw.isPrivate) return null;
  const type = modern ? ({ Event: 'event', Place: 'place' })[raw.category] : ({ EVENT: 'event', PLACE: 'place' })[raw.category];
  if (type !== 'event' && type !== 'place') throw new Error('Invalid team content category');
  const titleKo = str(raw.titleKo), titleEn = str(raw.titleEn);
  if (!titleKo || !titleEn) return null;
  const ko = locale === 'ko';
  const start = type === 'event' ? date(raw.startDate) : null;
  const end = type === 'event' ? (raw.endDate == null ? start : date(raw.endDate)) : null;
  if (type === 'event' && (!start || !end || end < start)) throw new Error('Invalid team event period');
  const address = str(modern ? raw.address : raw.addressKo);
  const openingHours = str(modern ? (ko ? raw.usageHoursKo : raw.usageHoursEn) : (ko ? raw.useTimeKo : null));
  const admission = str(modern ? (ko ? raw.feeKo : raw.feeEn) : (ko ? raw.useFeeKo : null));
  const closed = str(modern ? (ko ? raw.closedDaysKo : raw.closedDaysEn) : (ko ? raw.restDateKo : null));
  const description = str(ko ? raw.overviewKo : raw.overviewEn);
  const region = str(ko && raw.regionKo ? raw.regionKo : raw.regionEn);
  const coordinates = validateTourPoint({ latitude: raw.latitude, longitude: raw.longitude });
  const seen = new Set();
  const images = modern && Array.isArray(raw.images) ? [...raw.images]
    .filter(image => image && typeof image.id === 'string' && image.id && Number.isSafeInteger(image.sortOrder) && image.sortOrder >= 0 && safeUrl(image.imageUrl))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id))
    .flatMap(image => {
      const imageUrl = safeUrl(image.imageUrl);
      if (seen.has(imageUrl)) return [];
      seen.add(imageUrl);
      return [{ id: image.id, imageUrl, thumbnailUrl: safeUrl(image.thumbnailUrl),
        publicNuriType: types.has(image.publicNuriType) ? image.publicNuriType : 'Unknown',
        sortOrder: image.sortOrder, source: 'TourAPI (한국관광공사)' }];
    }).slice(0, 10) : [];
  const item = { mode: 'team-catalog', id: 'team-' + expected, contentId: String(expected), type, title: ko ? titleKo : titleEn,
    titleKo, titleEn, overviewKo: str(raw.overviewKo), overviewEn: str(raw.overviewEn), region, description, start, end,
    address, openingHours, admission, closed, homepage: safeUrl(modern ? raw.homepageUrl : raw.homepage),
    coordinates, coordinateSource: coordinates ? 'team-catalog-unreviewed' : null, images };
  // Coordinates are not independently verified; do not pass them as reviewed route data.
  return { ...item, guide: buildGuide(item, locale) };
}

export function createTeamDetailReader({ endpoint, profile, fetchImpl = fetch }) {
  const selected = contract(profile);
  const url = new URL(endpoint);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/api/graphql' || url.search || url.hash) throw new Error('Invalid team GraphQL endpoint');
  return async (id, locale = 'ko') => {
    const key = selected.id(id);
    if (key === null) throw new Error('Invalid team content ID');
    const response = await fetchImpl(url.href, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: selected.query, variables: { id: key } }),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) throw new Error('Team GraphQL unavailable');
    const body = await response.json();
    if (!body || body.errors?.length || !body.data || !Object.hasOwn(body.data, 'content')) throw new Error('Team GraphQL contract error');
    return projectTeamDetail(body.data.content, { profile, id, locale });
  };
}
