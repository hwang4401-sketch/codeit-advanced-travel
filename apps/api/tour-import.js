import {normalizeTourItem} from './tour-adapter.js';
import {todayKst} from '../../packages/shared/catalog.js';
// Three bounded collection queries; no automatic scheduler or translation calls.
export async function collectPreview(client, {today = todayKst(), pageLimit = 1, rowsPerPage = 20, onBatch = null} = {}) {
  if (!Number.isInteger(pageLimit) || pageLimit < 1 || pageLimit > 20 || !Number.isInteger(rowsPerPage) || rowsPerPage < 1 || rowsPerPage > 100) throw new Error('Invalid collection limits');
  const tasks = [
    {operation:'searchFestival2', params:{eventStartDate:today.replaceAll('-', '')}, typeHint:'event'},
    {operation:'areaBasedList2', params:{contentTypeId:'12'}, typeHint:'place'},
    {operation:'areaBasedList2', params:{contentTypeId:'14'}, typeHint:'place'}
  ];
  const summary = {calls:0, fetched:0, accepted:0, skipped:0, staged:0};
  for (const task of tasks) {
    for (let pageNo = 1; pageNo <= pageLimit; pageNo++) {
      const response = await client.getPage(task.operation, {...task.params, pageNo, numOfRows:rowsPerPage});
      summary.calls++;
      const accepted = [];
      for (const item of response.items) {
        summary.fetched++;
        try {
          const row = normalizeTourItem(item, {}, task.typeHint);
          if (row.type === 'event' && row.end < today) { summary.skipped++; continue; }
          accepted.push(row);
          summary.accepted++;
        } catch { summary.skipped++; }
      }
      if (onBatch && accepted.length) { await onBatch(accepted); summary.staged += accepted.length; }
      if (response.items.length === 0 || pageNo * rowsPerPage >= response.totalCount) break;
    }
  }
  return summary;
}
