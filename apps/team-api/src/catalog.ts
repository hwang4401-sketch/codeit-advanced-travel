import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { GraphQLError } from 'graphql';
import { createHash } from 'node:crypto';
import { databaseConfig } from './runtime-config.js';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import { and, or } from '@prisma/orm-postgres/orm-client';
import type { Contract } from './prisma/contract.js';
import contractJson from './prisma/contract.json' with { type: 'json' };

const regionNames: Record<string, string> = {
  '1':'Seoul','2':'Incheon','3':'Daejeon','4':'Daegu','5':'Gwangju','6':'Busan','7':'Ulsan','8':'Sejong',
  '31':'Gyeonggi','32':'Gangwon','33':'Chungbuk','34':'Chungnam','35':'Gyeongbuk','36':'Gyeongnam','37':'Jeonbuk','38':'Jeonnam','39':'Jeju',
};
const todayKst = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
const iso = (d: Date | null) => d?.toISOString().slice(0,10) ?? null;
const asDate = (s: string) => new Date(s+'T00:00:00.000Z');
const nextDay = (s: string) => new Date(asDate(s).getTime()+86400000);
const invalid = () => new GraphQLError('Invalid catalog query', { extensions: { code:'BAD_USER_INPUT' } });
function checkDate(s: string | undefined) {
  if (s == null) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(asDate(s).getTime()) || iso(asDate(s)) !== s) throw invalid();
  return s;
}
interface EventArgs { search?: string; areaCode?: string; periodFrom?: string; periodTo?: string; limit?: number; cursor?: string }
function pagination(args: EventArgs, today: string, category: 'Event' | 'Place') {
  const search = args.search?.trim() ?? '';
  const area = args.areaCode?.trim() ?? '';
  const from = checkDate(args.periodFrom ?? undefined), to = checkDate(args.periodTo ?? undefined);
  const limit = args.limit ?? 20;
  if (search.length > 100 || (area && !Object.hasOwn(regionNames,area)) || (from && to && from > to) || !Number.isInteger(limit) || limit < 1 || limit > 50) throw invalid();
  const token = createHash('sha256').update(JSON.stringify([category,search,area,from,to,today,limit])).digest('base64url').slice(0,16);
  let offset = 0;
  if (args.cursor != null) {
    const m = /^([0-9]{1,5})\.([A-Za-z0-9_-]{16})$/.exec(args.cursor);
    if (!m || m[2] !== token || Number(m[1]) < 1 || Number(m[1]) > 10000) throw invalid();
    offset = Number(m[1]);
  }
  return { search,area,from,to,limit,offset,token };
}
export function createDb() {
  const {url}=databaseConfig(process.env);
  return postgres({ contract: contractFromJson<Contract>(contractJson), url,
    poolOptions:{connectionTimeoutMillis:2500,idleTimeoutMillis:30000} });
}
@Injectable()
export class CatalogRepository implements OnModuleDestroy {
  private readonly db = createDb();
  async onModuleDestroy() { await this.db.close(); }
  async ready() { await this.db.orm.public.Content.select('id').limit(1).all(); }
  async detail(id: string) {
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw invalid();
    const row = await this.db.orm.public.Content.where({id,isPrivate:false}).first();
    if (!row || !row.titleKo.trim() || !row.titleEn?.trim()) return null;
    const start = iso(row.startDate), end = iso(row.endDate);
    if (row.category === 'Event' && (!start || (end && end < start))) return null;
    const images = await this.db.orm.public.ContentImage.where({contentId:id})
      .orderBy([image => image.sortOrder.asc(), image => image.id.asc()]).limit(10).all();
    return {
      ...row, regionEn: regionNames[row.areaCode] ?? null,
      startDate: start, endDate: end, images,
    };
  }
  async events(args: EventArgs) { return this.list(args,'Event'); }
  async places(args: Omit<EventArgs,'periodFrom'|'periodTo'>) { return this.list(args,'Place'); }
  private async list(args: EventArgs, category: 'Event'|'Place') {
    const today = todayKst(), todayDate = asDate(today);
    const p = pagination(args,today,category);
    const query = this.db.orm.public.Content.where((c,{fns}) => {
      const clauses = [
        c.category.eq(category), c.isPrivate.eq(false), c.titleEn.isNotNull(),
        // Same identity and nonblank title rules as detail(), applied before pagination.
        fns.raw`${c.id} ~ '^[A-Za-z0-9_-]{1,80}$'`.returns('pg/bool@1'),
        fns.raw`btrim(coalesce(${c.titleEn}, ''), U&'\\0009\\000A\\000B\\000C\\000D\\0020\\00A0\\1680\\2000\\2001\\2002\\2003\\2004\\2005\\2006\\2007\\2008\\2009\\200A\\2028\\2029\\202F\\205F\\3000\\FEFF') <> ''`.returns('pg/bool@1'),
        fns.raw`btrim(${c.titleKo}, U&'\\0009\\000A\\000B\\000C\\000D\\0020\\00A0\\1680\\2000\\2001\\2002\\2003\\2004\\2005\\2006\\2007\\2008\\2009\\200A\\2028\\2029\\202F\\205F\\3000\\FEFF') <> ''`.returns('pg/bool@1'),
      ];
      if (category==='Event') clauses.push(c.startDate.isNotNull(),
        or(c.endDate.gte(todayDate),and(c.endDate.isNull(),c.startDate.gte(todayDate))),
        fns.raw`(${c.endDate} IS NULL OR (${c.endDate} AT TIME ZONE 'UTC')::date >= (${c.startDate} AT TIME ZONE 'UTC')::date)`.returns('pg/bool@1'));
      if (p.search) {
        const pattern = '%'+p.search.replace(/[\\%_]/g,'\\$&')+'%';
        clauses.push(or(c.titleEn.ilike(pattern),c.titleKo.ilike(pattern)));
      }
      if (p.area) clauses.push(c.areaCode.eq(p.area));
      if (p.from) clauses.push(or(c.endDate.gte(asDate(p.from)),and(c.endDate.isNull(),c.startDate.gte(asDate(p.from)))));
      if (p.to) clauses.push(c.startDate.lt(nextDay(p.to)));
      return fns.and(...clauses);
    });
    const ordered = category==='Event' ? query.orderBy([c=>c.startDate.asc(),c=>c.id.asc()]) : query.orderBy(c=>c.id.asc());
    const rows = await ordered.offset(p.offset).limit(p.limit+1).all();
    const items = rows.slice(0,p.limit).map(row=>({
      id:row.id,titleKo:row.titleKo,titleEn:row.titleEn,regionEn:regionNames[row.areaCode]??null,
      representativeImageUrl:row.representativeImageUrl,startDate:iso(row.startDate),endDate:iso(row.endDate),
      isOngoing:iso(row.startDate)!<=today,
    }));
    return {items,nextCursor:rows.length>p.limit && p.offset+p.limit<=10000 ? (p.offset+p.limit)+'.'+p.token:null};
  }
}
