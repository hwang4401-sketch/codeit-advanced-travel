import {createHash} from 'node:crypto';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Compare all source fields, not just the modification timestamp.
export function sourceRevision(source) {
  return digest([source.sourceId,source.type,source.titleKo,source.addressKo,source.region,source.start,source.end,source.image,source.sourceModifiedAt]);
}

export function prepareTranslation(source, {titleEn,expectedSourceRevision}) {
  if (expectedSourceRevision !== sourceRevision(source)) throw new Error('Source changed; refresh before translating');
  if (typeof titleEn !== 'string' || !titleEn.trim() || titleEn.trim().length > 500) throw new Error('A non-empty English title is required');
  const title = titleEn.trim();
  // This is a quality guard, not proof of translation accuracy. Human review is still required.
  if (!/[A-Za-z]/.test(title)) throw new Error('English title requires Latin text');
  return {sourceRevision:expectedSourceRevision,titleEn:title};
}

export function reviewToken(sourceRevision,titleEn,nonce) {
  return digest([sourceRevision,titleEn,nonce]);
}
