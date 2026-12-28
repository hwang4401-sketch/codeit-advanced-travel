import {normalizeTourItem} from './tour-adapter.js';
import {todayKst} from '../../packages/shared/catalog.js';
// Three bounded collection queries; no automatic scheduler or translation calls.
export async function collectPreview(client, {today = todayKst(), pageLimit = 1, rowsPerPage = 20, onBatch = null, includeEnded = false, normalizeItem = (item, task) => normalizeTourItem(item, {}, task.typeHint), chooseDuplicate = (prior, row) => row.sourceModifiedAt > prior.sourceModifiedAt ? row : prior} = {}) {
  if (!Number.isInteger(pageLimit) || pageLimit < 1 || pageLimit > 20 || !Number.isInteger(rowsPerPage) || rowsPerPage < 1 || rowsPerPage > 100) throw new Error('Invalid collection limits');
  const tasks = [
    {operation:'searchFestival2', params:{eventStartDate:today.replaceAll('-', '')}, typeHint:'event'},
    {operation:'areaBasedList2', params:{contentTypeId:'12'}, typeHint:'place'},
    {operation:'areaBasedList2', params:{contentTypeId:'14'}, typeHint:'place'}
  ];
  const summary = {calls:0, fetched:0, accepted:0, skipped:0, duplicates:0, staged:0};
  const unique = new Map();
  for (const task of tasks) {
    for (let pageNo = 1; pageNo <= pageLimit; pageNo++) {
      const response = await client.getPage(task.operation, {...task.params, pageNo, numOfRows:rowsPerPage});
      summary.calls++;
      for (const item of response.items) {
        summary.fetched++;
        let row;
        try { row = normalizeItem(item, task); }
        catch { summary.skipped++; continue; }
        if (!includeEnded && row.type === 'event' && row.end < today) { summary.skipped++; continue; }
        const prior = unique.get(row.sourceId);
        if (prior) summary.duplicates++;
        // A conflicting duplicate may abort the entire batch; never swallow it as an invalid item.
        unique.set(row.sourceId, prior ? chooseDuplicate(prior,row) : row);
      }
      if (response.items.length === 0 || pageNo * rowsPerPage >= response.totalCount) break;
    }
  }
  const accepted = [...unique.values()];
  summary.accepted = accepted.length;
  // A failed page never writes a partial collection. The repository writes this single batch transactionally.
  if (onBatch && accepted.length) { await onBatch(accepted); summary.staged = accepted.length; }
  return summary;
}
