import { notFound } from 'next/navigation';
import { action, cardMedia, catalogCard, catalogMeta, catalogNotice, description, detailHero, placeMedia, title } from '../../styles.css';

type CatalogItem = { id: string; type: 'event' | 'place'; title: string; region: string; start?: string; end?: string; description?: string; image?: string | null };
const apiBase = process.env.NORI_API_BASE_URL || 'http://127.0.0.1:4000';

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) notFound();
  let item: CatalogItem | null = null;
  let unavailable = false;
  let missing = false;
  try {
    const response = await fetch(`${apiBase}/catalog/${encodeURIComponent(id)}`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
    if (response.status === 404) missing = true;
    if (!response.ok && !missing) throw new Error('Local API unavailable');
    if (!missing) item = (await response.json()) as CatalogItem;
  } catch (error) {
    unavailable = true;
  }
  if (missing) notFound();
  if (unavailable || !item) return <section className={catalogNotice} role="status">
    <h1>Local catalog unavailable</h1><p>Start the API with <code>npm run dev:api</code> and refresh.</p>
    <a href="/explore">Back to explore</a>
  </section>;
  return <article aria-labelledby="detail-title">
    <a href={`/explore?type=${item.type}`}>← Back to {item.type === 'event' ? 'events' : 'places'}</a>
    <div className={detailHero}><div><p className={catalogMeta}>{item.type === 'event' ? 'FESTIVAL / EVENT' : 'DESTINATION'} · {item.region}</p>
    <h1 id="detail-title" className={title}>{item.title}</h1>
    <p className={description}>Illustrative sample only. Dates and descriptions are not verified travel information.</p></div>
    <div className={item.type === 'event' ? cardMedia : placeMedia} aria-label="Illustration placeholder, not a real photograph">{item.type === 'event' ? 'DISCOVER AN EVENT' : 'DISCOVER A PLACE'}</div></div>
    <section className={catalogCard}>
      <h2>About this {item.type}</h2>
      {item.start && <p><strong>Dates:</strong> {item.start}{item.end && item.end !== item.start ? ` – ${item.end}` : ''}</p>}
      <p><strong>Region:</strong> {item.region}</p>
      <p>{item.description || 'No description available.'}</p>
    </section>
    <section className={catalogNotice}><h2>Planning your visit</h2><p>Maps, bookings, and comments are not connected in this prototype.</p></section>
    <a className={action} href="/explore">Explore more</a>
  </article>;
}
