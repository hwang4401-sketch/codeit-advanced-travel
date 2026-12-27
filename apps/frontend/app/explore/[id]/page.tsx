import { getLocale, tr } from '../../i18n';
import { notFound } from 'next/navigation';
import { action, cardMedia, catalogCard, catalogMeta, catalogNotice, description, detailHero, placeMedia, title } from '../../styles.css';

type Guide = {source?: string; summary: string | null; category: string; culturalContext: string | null; address: string | null; openingHours: string | null; admission: string | null; closed: string | null};
type CatalogItem = { guide?: Guide; id: string; type: 'event' | 'place'; title: string; region: string; start?: string; end?: string; description?: string; image?: string | null };
const apiBase = process.env.NORI_API_BASE_URL || 'http://127.0.0.1:4000';

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await getLocale();
  const t = (value: string) => tr(locale, value);
  const { id } = await params;
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) notFound();
  let item: CatalogItem | null = null;
  let unavailable = false;
  let missing = false;
  try {
    const response = await fetch(`${apiBase}/catalog/${encodeURIComponent(id)}?lang=${locale}`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
    if (response.status === 404) missing = true;
    if (!response.ok && !missing) throw new Error('Local API unavailable');
    if (!missing) item = (await response.json()) as CatalogItem;
  } catch (error) {
    unavailable = true;
  }
  if (missing) notFound();
  if (unavailable || !item) return <section className={catalogNotice} role="status">
    <h1>{t('Local catalog unavailable')}</h1><p>{t("Start the API with")} <code>npm run dev:api</code> {t("and refresh.")}</p>
    <a href="/explore">{t('Back to explore')}</a>
  </section>;
  return <article aria-labelledby="detail-title">
    <a href={`/explore?type=${item.type}`}>← {t(item.type === 'event' ? 'Back to events' : 'Back to places')}</a>
    <div className={detailHero}><div><p className={catalogMeta}>{t(item.type === 'event' ? 'FESTIVAL / EVENT' : 'DESTINATION')} · {t(item.region)}</p>
    <h1 id="detail-title" className={title}>{item.title}</h1>
    <p className={description}>{t(item.guide?.source==='reviewed-source'?'Reviewed source records, confirm latest information before visiting.':'Illustrative sample only. Dates and descriptions are not verified travel information.')}</p></div>
    <div className={item.type === 'event' ? cardMedia : placeMedia} aria-label="Illustration placeholder, not a real photograph">{t(item.type === 'event' ? 'DISCOVER AN EVENT' : 'DISCOVER A PLACE')}</div></div>
    <section className={catalogCard}>
      <h2>{t(item.type === 'event' ? 'About this event' : 'About this place')}</h2>
      {item.start && <p><strong>{t("Dates:")}</strong> {item.start}{item.end && item.end !== item.start ? ` – ${item.end}` : ''}</p>}
      <p><strong>{t("Region:")}</strong> {t(item.region)}</p>
      <p>{item.guide?.summary || item.description || t('No description available.')}</p>
      {item.guide && <dl>
        <dt>{t('Address')}</dt><dd>{item.guide.address || t('Not provided')}</dd>
        <dt>{t('Opening hours')}</dt><dd>{item.guide.openingHours || t('Not provided')}</dd>
        <dt>{t('Admission')}</dt><dd>{item.guide.admission || t('Not provided')}</dd>
        <dt>{t('Closed')}</dt><dd>{item.guide.closed || t('Not provided')}</dd>
      </dl>}
      {item.description && item.guide?.summary && item.description !== item.guide.summary && <details><summary>{t('Full source description')}</summary><p>{item.description}</p></details>}
    </section>
    {item.guide?.culturalContext && <section className={catalogCard} style={{marginTop:20}}><h2>{t('Cultural visitor guide')}</h2><p>{item.guide.culturalContext}</p><small>{t('General guidance, not a verified venue policy.')}</small></section>}
    <section className={catalogNotice}><h2>{t('Planning your visit')}</h2><p>{t('Maps, bookings, and comments are not connected in this prototype.')}</p></section>
    <a className={action} href="/explore">{t('Explore more')}</a>
  </article>;
}
