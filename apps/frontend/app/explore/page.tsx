import { action, cardBody, cardLink, cardMedia, cardTitle, catalogGrid, catalogMeta, catalogNotice, catalogToolbar, description, placeMedia, searchButton, searchField, searchInput, tabLink, title } from '../styles.css';

type CatalogItem = { id: string; type: 'event' | 'place'; title: string; region: string; start?: string; end?: string; description?: string };
type CatalogResponse = { items: CatalogItem[]; total: number; nextOffset: number | null };
type Query = { type?: string; q?: string; region?: string; offset?: string };
const apiBase = process.env.NORI_API_BASE_URL || 'http://127.0.0.1:4000';

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Query> }) {
  const params = await searchParams;
  const type = params.type === 'place' ? 'place' : 'event';
  const q = (params.q || '').slice(0, 100);
  const region = ['Seoul', 'Busan'].includes(params.region || '') ? params.region! : '';
  const offset = /^\d+$/.test(params.offset || '') ? Math.min(Number(params.offset), 10000) : 0;
  const query = new URLSearchParams({ type, q, region, offset: String(offset) });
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
    <p className={catalogMeta}>NORi / DISCOVER</p>
    <h1 id="explore-title" className={title}>Explore {type === 'event' ? 'festivals' : 'places'} in Korea.</h1>
    <p className={description}>Browse local prototype records. These are synthetic samples, not verified events or bookings.</p>
    <nav className={catalogToolbar} aria-label="Catalog category">
      <a className={tabLink} href={categoryUrl("event")} aria-current={type === 'event' ? 'page' : undefined}>Festivals & events</a>
      <a className={tabLink} href={categoryUrl("place")} aria-current={type === 'place' ? 'page' : undefined}>Places</a>
    </nav>
    <form action="/explore" className={catalogToolbar} role="search">
      <input type="hidden" name="type" value={type} />
      <label className={searchField}>Search <input className={searchInput} name="q" defaultValue={q} placeholder="Search destinations" maxLength={100} /></label>
      <label className={searchField}>Region <select className={searchInput} name="region" defaultValue={region}><option value="">All regions</option><option value="Seoul">Seoul</option><option value="Busan">Busan</option></select></label>
      <button className={searchButton} type="submit">Search</button>
      {(q || region) && <a href={`/explore?type=${type}`}>Clear filters</a>}
    </form>
    {!result ? <div role="status" className={catalogNotice}><h2>Local catalog is not connected</h2><p>Start the local API with <code>npm run dev:api</code>, then refresh this page. No live data has been fetched.</p></div> :
      <><p role="status">{result.total} sample {result.total === 1 ? 'result' : 'results'}</p>
      <div className={catalogGrid}>{result.items.map(item => <article key={item.id}>
        <a className={cardLink} href={`/explore/${encodeURIComponent(item.id)}`}><div className={item.type === 'event' ? cardMedia : placeMedia} aria-label="Illustration placeholder, not a real photograph">{item.type === 'event' ? 'DISCOVER AN EVENT' : 'DISCOVER A PLACE'}</div></a>
        <div className={cardBody}><p className={catalogMeta}>{item.type === 'event' ? 'FESTIVAL / EVENT' : 'DESTINATION'} · {item.region}</p>
        <h2 className={cardTitle}><a className={cardLink} href={`/explore/${encodeURIComponent(item.id)}`}>{item.title}</a></h2>
        {item.start && <p>{item.start}{item.end && item.end !== item.start ? ` – ${item.end}` : ''}</p>}
        <p>{item.description}</p></div>
      </article>)}</div>
      {result.items.length === 0 && <p>No matching samples. Try another search.</p>}
      {offset > 0 && <a className={action} href={`/explore?${new URLSearchParams({ type, q, region, offset: String(prevOffset) })}`}>Previous page</a>}
      {result.nextOffset !== null && <a className={action} href={`/explore?${new URLSearchParams({ type, q, region, offset: String(result.nextOffset) })}`}>Next page</a>}</>}
  </section>;
}
