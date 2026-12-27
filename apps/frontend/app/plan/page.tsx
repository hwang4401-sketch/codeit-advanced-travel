import { getLocale, tr } from '../i18n';
import { catalogCard, catalogToolbar, catalogNotice, catalogGrid, searchField, searchInput, searchButton, cardLink, title, description, catalogMeta } from '../styles.css';

type Query = Record<string, string | string[] | undefined>;
type Recommendation = { id: string; title: string; type: string; category: string; region: string; start: string | null; end: string | null; summary: string | null; reasons: string[] };
type Result = { items: Recommendation[] };
const apiBase = process.env.NORI_API_BASE_URL || 'http://127.0.0.1:4000';
const first = (value: Query[string]) => Array.isArray(value) ? value[0] : value;
const regions = ['Seoul','Busan','Daegu','Incheon','Gwangju','Daejeon','Ulsan','Sejong','Gyeonggi','Gangwon','Chungbuk','Chungnam','Jeonbuk','Jeonnam','Gyeongbuk','Gyeongnam','Jeju'];
const interests = ['all','festival','exhibition','museum','event','place'];
export default async function PlanPage({searchParams}:{searchParams:Promise<Query>}) {
  const locale=await getLocale();
  const t=(value:string)=>tr(locale,value);
  const p=await searchParams;
  const submitted=first(p.from)!==undefined || first(p.to)!==undefined;
  const region=first(p.region)||'Seoul', interest=first(p.interest)||'all';
  const from=first(p.from)||'', to=first(p.to)||'';
  let result:Result|null=null, error='';
  if(submitted){
    try {
      const q=new URLSearchParams({region,interest,from,to,lang:locale});
      const response=await fetch(apiBase+'/recommendations?'+q,{cache:'no-store',signal:AbortSignal.timeout(2500)});
      if(response.status===400) error='Choose a valid date range of 1–7 days.';
      else if(!response.ok) error='Local catalog unavailable';
      else result=await response.json();
    } catch {error='Local catalog unavailable';}
  }
  return <section>
    <p className={catalogMeta}>{t('YOUR JOURNEY, YOUR WAY · KOREA')}</p>
    <h1 className={title}>{t('Find your travel ideas')}</h1>
    <p className={description}>{t('Choose a region, interests and travel dates. Suggestions use local sample data, not verified bookings.')}</p>
    <form action="/plan" className={catalogToolbar}>
      <label className={searchField}>{t('Region')}<select className={searchInput} name="region" defaultValue={region}>{regions.map(r=><option key={r} value={r}>{t(r)}</option>)}</select></label>
      <label className={searchField}>{t('Interest')}<select className={searchInput} name="interest" defaultValue={interest}>{interests.map(i=><option key={i} value={i}>{t(i)}</option>)}</select></label>
      <label className={searchField}>{t('From')}<input className={searchInput} type="date" name="from" defaultValue={from} required /></label>
      <label className={searchField}>{t('To')}<input className={searchInput} type="date" name="to" defaultValue={to} required /></label>
      <button type="submit" className={searchButton}>{t('Find recommendations')}</button>
    </form>
    {error && <p className={catalogNotice} role="alert">{t(error)}</p>}
    {result && <section aria-live="polite"><h2>{t('Recommended experiences')} ({result.items.length})</h2>
      {result.items.length===0 && <p>{t('No matching samples. Try another search.')}</p>}
      <div className={catalogGrid}>{result.items.map(item=><article className={catalogCard} key={item.id}>
        <p className={catalogMeta}>{t(item.category)} · {t(item.region)}</p><h3><a className={cardLink} href={'/explore/'+encodeURIComponent(item.id)}>{item.title}</a></h3>
        {item.start&&<p>{item.start}{item.end&&item.end!==item.start?' – '+item.end:''}</p>}
        {item.summary&&<p>{item.summary}</p>}
        <ul>{item.reasons.map(reason=><li key={reason}>{t(reason)}</li>)}</ul>
      </article>)}</div>
    </section>}
  </section>;
}
