import { existsSync } from 'node:fs';
type Env = Record<string,string|undefined>;
const local = ['localhost','127.0.0.1','[::1]'];
function approved(env: Env) {
  return env.NORI_RUNTIME_MODE==='team-deployment' && env.NORI_TEAM_CONTRACT_APPROVED==='yes';
}
export function databaseConfig(env: Env, fileExists=existsSync) {
  const url=env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');
  let parsed: URL;
  try { parsed=new URL(url); } catch { throw new Error('Invalid DATABASE_URL'); }
  if (!['postgres:','postgresql:'].includes(parsed.protocol)) throw new Error('PostgreSQL URL required');
  if (env.NORI_RUNTIME_MODE === 'team-deployment') {
    if (!approved(env)) throw new Error('Team contract approval is required');
    if (local.includes(parsed.hostname) || !parsed.username || !parsed.password ||
        parsed.searchParams.getAll('sslmode').length!==1 || parsed.searchParams.get('sslmode')!=='verify-full' ||
        [...parsed.searchParams.keys()].some(k=>['ssl','sslrootcert','sslcert','sslkey','uselibpqcompat'].includes(k.toLowerCase())) ||
        !env.NODE_EXTRA_CA_CERTS || !fileExists(env.NODE_EXTRA_CA_CERTS)) {
      throw new Error('Approved remote PostgreSQL requires certificate verification and credentials');
    }
  } else if ((env.NORI_RUNTIME_MODE && env.NORI_RUNTIME_MODE!=='local-preview') ||
      !local.includes(parsed.hostname) || parsed.pathname!=='/nori_team_preview') {
    throw new Error('Only the local nori_team_preview database is permitted');
  }
  return {url};
}
export function listenHost(env: Env) {
  if (!env.NORI_LISTEN_HOST || env.NORI_LISTEN_HOST==='127.0.0.1') return '127.0.0.1';
  if (env.NORI_LISTEN_HOST==='0.0.0.0' && approved(env)) return '0.0.0.0';
  throw new Error('Public container binding requires explicit team contract approval');
}
