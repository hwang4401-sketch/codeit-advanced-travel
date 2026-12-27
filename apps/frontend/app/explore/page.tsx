import { getLocale, tr } from '../i18n';
import { action, cardBody, cardLink, cardMedia, cardTitle, catalogGrid, catalogMeta, catalogNotice, catalogToolbar, description, placeMedia, searchButton, searchField, searchInput, tabLink, title } from '../styles.css';

type CatalogItem = { id: string; type: 'event' | 'place'; title: string; region: string; start?: string; end?: string; description?: string };
type CatalogResponse = { mode?: string; items: CatalogItem[]; total: number; nextOffset: number | null };
type Query = Record<string, string | string[] | undefined>;
const first = (value: Query[string]) => Array.isArray(value) ? value[0] : value;
const apiBase = process.env.NORI_API_BASE_URL || 'http://127.0.0.1:4000';

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Query> }) {
  const locale = await getLocale();
  const t = (value: string) => tr(locale, value);
  const params = await searchParams;
  const type = first(params.type) === 'place' ? 'place' : 'event';
  const q = (first(params.q) || '').slice(0, 100);
  const regionParam = first(params.region) || '';
  const region = ['Seoul', 'Busan'].includes(regionParam) ? regionParam : '';
  const offsetParam = first(params.offset) || '';
  const offset = /^\d+$/.test(offsetParam) ? Math.min(Number(offsetParam), 10000) : 0;
  const query = new URLSearchParams({ type, q, region, offset: String(offset), lang: locale });
  const categoryUrl = (category: string) => `/explore?${new URLSearchParams({ type: category, q, region })}`;
  const prevOffset = Math.max(0, offset - 12);
  let result: CatalogResponse | null = null;
  try {
    const response = await fetch(`${apiBase}/catalog?${query}`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
    if (response.ok) result = (await response.json()) as CatalogResponse;
  } catch {
    // The independent local API may not be running; never present invented live listings.
  }
  return <section aria-labelledby="explore-title">
    <p className={catalogMeta}>{t('NORi / DISCOVER')}</p>
    <h1 id="explore-title" className={title}>{t(type === 'event' ? 'Explore festivals in Korea.' : 'Explore places in Korea.')}</h1>
    <p className={description}>{t(result?.mode==='reviewed-source'?'Reviewed source records, confirm latest information before visiting.':'Browse local prototype records. These are synthetic samples, not verified events or bookings.')}</p>
    <nav className={catalogToolbar} aria-label="Catalog category">
      <a className={tabLink} href={categoryUrl("event")} aria-current={type === 'event' ? 'page' : undefined}>{t('Festivals & events')}</a>
      <a className={tabLink} href={categoryUrl("place")} aria-current={type === 'place' ? 'page' : undefined}>{t('Places')}</a>
    </nav>
    <form action="/explore" className={catalogToolbar} role="search">
      <input type="hidden" name="type" value={type} />
      <label className={searchField}>{t("Search")} <input className={searchInput} name="q" defaultValue={q} placeholder={t("Search destinations")} maxLength={100} /></label>
      <label className={searchField}>{t("Region")} <select className={searchInput} name="region" defaultValue={region}><option value="">{t('All regions')}</option><option value="Seoul">{t('Seoul')}</option><option value="Busan">{t('Busan')}</option></select></label>
      <button className={searchButton} type="submit">{t('Search')}</button>
      {(q || region) && <a href={`/explore?type=${type}`}>{t('Clear filters')}</a>}
    </form>
    {!result ? <div role="status" className={catalogNotice}><h2>{t('Local catalog is not connected')}</h2><p>{t("Start the local API with")} <code>npm run dev:api</code>, {t("then refresh this page. No live data has been fetched.")}</p></div> :
      <><p role="status">{result.total}{locale === 'en' ? ' ' : ''}{t(result.mode==='reviewed-source'?(locale==='en'&&result.total===1?'record':'records'):(locale === 'en' && result.total === 1 ? 'sample result' : 'sample results'))}</p>
      <div className={catalogGrid}>{result.items.map(item => <article key={item.id}>
        <a className={cardLink} href={`/explore/${encodeURIComponent(item.id)}`}><div className={item.type === 'event' ? cardMedia : placeMedia} aria-label="Illustration placeholder, not a real photograph">{t(item.type === 'event' ? 'DISCOVER AN EVENT' : 'DISCOVER A PLACE')}</div></a>
        <div className={cardBody}><p className={catalogMeta}>{t(item.type === 'event' ? 'FESTIVAL / EVENT' : 'DESTINATION')} · {t(item.region)}</p>
        <h2 className={cardTitle}><a className={cardLink} href={`/explore/${encodeURIComponent(item.id)}`}>{item.title}</a></h2>
        {item.start && <p>{item.start}{item.end && item.end !== item.start ? ` – ${item.end}` : ''}</p>}
        <p>{item.description}</p></div>
      </article>)}</div>
      {result.items.length === 0 && <p>{t('No matching records. Try another search.')}</p>}
      {offset > 0 && <a className={action} href={`/explore?${new URLSearchParams({ type, q, region, offset: String(prevOffset) })}`}>{t('Previous page')}</a>}
      {result.nextOffset !== null && <a className={action} href={`/explore?${new URLSearchParams({ type, q, region, offset: String(result.nextOffset) })}`}>{t('Next page')}</a>}</>}
  </section>;
}
