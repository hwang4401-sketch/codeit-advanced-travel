const url = new URL(process.env.DATABASE_URL ?? '');
if (!['postgres:','postgresql:'].includes(url.protocol) ||
    !['localhost','127.0.0.1','[::1]'].includes(url.hostname) ||
    url.pathname !== '/nori_team_preview' || process.env.NORI_DISPOSABLE_DB !== 'yes') {
  throw new Error('DB init requires explicit disposable local nori_team_preview');
}
