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
export function buildGuide(item) {
  const start = validDate(item.start) ? item.start : null;
  const end = validDate(item.end) && start && item.end >= start ? item.end : null;
  return {
    method: 'source-excerpt-v1',
    summary: excerpt(item.description),
    category: item.type === 'event' ? 'event' : 'place',
    period: start ? { start, end } : null,
    region: text(item.region),
    address: text(item.address),
    openingHours: text(item.openingHours),
    admission: text(item.admission),
    closed: text(item.closed),
    source: item.id?.startsWith('demo-') ? 'sample' : 'reviewed-source',
  };
}
