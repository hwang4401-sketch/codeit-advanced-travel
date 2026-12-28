#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
manager="${NORI_PACKAGE_MANAGER:-npm}"
case "$manager" in npm|pnpm) ;; *) echo "Unsupported package manager" >&2; exit 2;; esac
for tool in initdb pg_ctl psql createdb node "$manager"; do command -v "$tool" >/dev/null; done
tmp="$(mktemp -d "${TMPDIR:-/tmp}/nori-preview.XXXXXX")"
port="$(node --input-type=module -e "import net from 'node:net';const s=net.createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")"
cleanup() {
  if [ -f "$tmp/data/postmaster.pid" ]; then pg_ctl -D "$tmp/data" -m fast -w stop >/dev/null || return; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
initdb -D "$tmp/data" -U nori_preview -A trust --no-locale -E UTF8 >/dev/null
pg_ctl -D "$tmp/data" -l "$tmp/postgres.log" -o "-h 127.0.0.1 -p $port -k $tmp" -w start >/dev/null
createdb -h 127.0.0.1 -p "$port" -U nori_preview nori_team_preview
export DATABASE_URL="postgresql://nori_preview@127.0.0.1:$port/nori_team_preview"
export NORI_DISPOSABLE_DB=yes
"$manager" run db:init:local
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO "Content" ("id","category","sourceContentTypeId","titleKo","titleEn","areaCode","startDate","endDate","isPrivate","overviewEn","latitude","longitude")
VALUES
('preview-ongoing','Event',15,'예시 진행','Synthetic ongoing','1',(now() AT TIME ZONE 'Asia/Seoul')::date-1,(now() AT TIME ZONE 'Asia/Seoul')::date+2,false,'Synthetic source description',37.5,127),
('preview-upcoming','Event',15,'예시 예정','Synthetic upcoming','6',(now() AT TIME ZONE 'Asia/Seoul')::date+5,(now() AT TIME ZONE 'Asia/Seoul')::date+6,false,null,null,null),
('preview-ended','Event',15,'예시 종료','Synthetic ended','1',(now() AT TIME ZONE 'Asia/Seoul')::date-6,(now() AT TIME ZONE 'Asia/Seoul')::date-4,false,null,null,null),
('preview-private','Event',15,'예시 비공개','Synthetic private','1',(now() AT TIME ZONE 'Asia/Seoul')::date,(now() AT TIME ZONE 'Asia/Seoul')::date+2,true,null,null,null),
('preview-pending','Event',15,'예시 번역대기',null,'1',(now() AT TIME ZONE 'Asia/Seoul')::date,(now() AT TIME ZONE 'Asia/Seoul')::date+2,false,null,null,null),
('preview-place','Place',12,'예시 장소','Synthetic place','1',null,null,false,null,null,null);
INSERT INTO "ContentImage" ("id","contentId","imageUrl","publicNuriType","sortOrder")
VALUES ('preview-image','preview-ongoing','https://example.test/image.jpg','Type3',0);
SQL
"$manager" run verify:local
node scripts/verify-ingestion.js
node scripts/verify-catalog-edges.js
if [ "${NORI_VERIFY_FRONTEND:-}" = yes ] || [ "${NORI_SERVE_FRONTEND:-}" = yes ]; then
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO "Content" ("id","category","sourceContentTypeId","titleKo","titleEn","areaCode","startDate","endDate","isPrivate")
SELECT 'page-'||lpad(i::text,2,'0'),'Event',15,'페이지 예시 '||i,'Pagination fixture '||i,'31',(now() AT TIME ZONE 'Asia/Seoul')::date+i,(now() AT TIME ZONE 'Asia/Seoul')::date+i+1,false
FROM generate_series(1,13) AS i;
SQL
  if [ "${NORI_SERVE_FRONTEND:-}" = yes ]; then
    node scripts/verify-frontend.js --serve
  else
    node scripts/verify-frontend.js
  fi
fi
