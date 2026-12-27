import { getLocale, tr } from '../i18n';
import { isTeamPreview } from '../catalog-preview';
import { catalogCard, catalogToolbar, catalogNotice, catalogGrid, searchField, searchInput, searchButton, cardLink, title, description, catalogMeta } from '../styles.css';

type Query = Record<string, string | string[] | undefined>;
type Recommendation = { id: string; title: string; type: string; category: string; region: string; start: string | null; end: string | null; summary: string | null; reasons: string[] };
type Day = { date: string; stops: Recommendation[]; method: string; distanceUnits: number | null; distanceKm?: number | null };
type Result = { mode?: string; items: Recommendation[]; days: Day[]; unassigned: string[] };
const apiBase = process.env.NORI_API_BASE_URL || 'http://127.0.0.1:4000';
const first = (value: Query[string]) => Array.isArray(value) ? value[0] : value;
const regions = ['Seoul','Busan','Daegu','Incheon','Gwangju','Daejeon','Ulsan','Sejong','Gyeonggi','Gangwon','Chungbuk','Chungnam','Jeonbuk','Jeonnam','Gyeongbuk','Gyeongnam','Jeju'];
const interests = ['all','festival','exhibition','museum','event','place'];
export default async function PlanPage({searchParams}:{searchParams:Promise<Query>}) {
  const locale=await getLocale();
  const t=(value:string)=>tr(locale,value);
  if(isTeamPreview()) return <section><h1 className={title}>{t('Find your travel ideas')}</h1><p className={catalogNotice} role="status">{t('Itinerary is not connected to the team catalog yet. No sample results are mixed in.')}</p><a href="/explore">{t('Back to explore')}</a></section>;
  const p=await searchParams;
  const submitted=first(p.from)!==undefined || first(p.to)!==undefined;
  const region=first(p.region)||'Seoul', interest=first(p.interest)||'all';
  const from=first(p.from)||'', to=first(p.to)||'';
  let result:Result|null=null, error='';
  if(submitted){
    try {
      const q=new URLSearchParams({region,interest,from,to,lang:locale});
      const response=await fetch(apiBase+'/itinerary?'+q,{cache:'no-store',signal:AbortSignal.timeout(2500)});
      if(response.status===400) error='Choose a valid date range of 1–7 days.';
      else if(!response.ok) error='Local catalog unavailable';
      else result=await response.json();
    } catch {error='Local catalog unavailable';}
  }
  return <section>
    <p className={catalogMeta}>{t('YOUR JOURNEY, YOUR WAY · KOREA')}</p>
    <h1 className={title}>{t('Find your travel ideas')}</h1>
    <p className={description}>{t('Choose a region, interests and travel dates. No bookings are made.')}</p>
    <form action="/plan" className={catalogToolbar}>
      <label className={searchField}>{t('Region')}<select className={searchInput} name="region" defaultValue={region}>{regions.map(r=><option key={r} value={r}>{t(r)}</option>)}</select></label>
      <label className={searchField}>{t('Interest')}<select className={searchInput} name="interest" defaultValue={interest}>{interests.map(i=><option key={i} value={i}>{t(i)}</option>)}</select></label>
      <label className={searchField}>{t('From')}<input className={searchInput} type="date" name="from" defaultValue={from} required /></label>
      <label className={searchField}>{t('To')}<input className={searchInput} type="date" name="to" defaultValue={to} required /></label>
      <button type="submit" className={searchButton}>{t('Build my itinerary')}</button>
    </form>
    {error && <p className={catalogNotice} role="alert">{t(error)}</p>}
    {result && <section aria-live="polite"><h2>{t('Recommended experiences')} ({result.items.length})</h2><p>{t(result.mode==='reviewed-source'?'Reviewed source records, confirm latest information before visiting.':'Local illustrative samples only.')}</p>
      {result.items.length===0 && <p>{t('No matching records. Try another search.')}</p>}
      <div className={catalogGrid}>{result.items.map(item=><article className={catalogCard} key={item.id}>
        <p className={catalogMeta}>{t(item.category)} · {t(item.region)}</p><h3><a className={cardLink} href={'/explore/'+encodeURIComponent(item.id)}>{item.title}</a></h3>
        {item.start&&<p>{item.start}{item.end&&item.end!==item.start?' – '+item.end:''}</p>}
        {item.summary&&<p>{item.summary}</p>}
        <ul>{item.reasons.map(reason=><li key={reason}>{t(reason)}</li>)}</ul>
      </article>)}</div>
    </section>}
    {result && <section style={{marginTop:40}} aria-labelledby="itinerary-title">
      <h2 id="itinerary-title">{t('Your daily itinerary')}</h2>
      <p className={description}>{t('Up to three stops per day. Events are scheduled only on matching dates. No reservations or real travel times are calculated.')}</p>
      <div className={catalogGrid}>{result.days.map((day,index)=><article className={catalogCard} key={day.date}>
        <p className={catalogMeta}>{t('Day')} {index+1} · {day.date}</p>
        {day.stops.length===0 ? <p>{t('Free time — no matching stops.')}</p> : <ol>{day.stops.map(stop=><li key={stop.id} style={{paddingBottom:10}}><a className={cardLink} href={'/explore/'+encodeURIComponent(stop.id)}>{stop.title}</a><br/><small>{t(stop.category)}</small></li>)}</ol>}
        {day.method==='sample-nearest-neighbor' && <p><strong>{t('Illustrative route order')}</strong><br/>{t('Synthetic grid distance')}: {day.distanceUnits} {t('demo units')}<br/><small>{t('This is not a real map distance or ETA.')}</small></p>}
        {day.method==='reviewed-straight-line' && <p><strong>{t('Approximate straight-line distance')}: {day.distanceKm} km</strong><br/><small>{t('Not road distance or travel time. Confirm the actual route separately.')}</small></p>}
        {day.method==='no-coordinates' && <p>{t('Route distance unavailable: verified coordinates are missing.')}</p>}
      </article>)}</div>
      {result.unassigned.length>0 && <p className={catalogNotice}>{t('Some recommendations could not be scheduled:')} {result.unassigned.length}</p>}
    </section>}
  </section>;
}
