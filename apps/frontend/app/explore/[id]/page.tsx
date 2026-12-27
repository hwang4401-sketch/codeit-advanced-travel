import { getLocale, tr } from '../../i18n';
import { isTeamPreview, previewReader } from '../../catalog-preview';
import { notFound } from 'next/navigation';
import { action, cardMedia, catalogCard, catalogMeta, catalogNotice, description, detailHero, placeMedia, title } from '../../styles.css';

type Guide = {source?: string; summary: string | null; category: string; culturalContext: string | null; address: string | null; openingHours: string | null; admission: string | null; closed: string | null};
type CatalogItem = { guide?: Guide; id: string; type: 'event' | 'place'; title: string; region: string | null; start?: string | null; end?: string | null; description?: string | null; images?: {id:string;publicNuriType:string}[]; image?: string | null };
const apiBase = process.env.NORI_API_BASE_URL || 'http://127.0.0.1:4000';

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await getLocale();
  const t = (value: string) => tr(locale, value);
  const { id } = await params;
  const team=isTeamPreview();
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) notFound();
  let item: CatalogItem | null = null;
  let unavailable = false;
  let missing = false;
  try {
    if(team) {
      item=await previewReader().detail(id,locale);
      missing=item===null;
    } else {
      const response = await fetch(`${apiBase}/catalog/${encodeURIComponent(id)}?lang=${locale}`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
      if (response.status === 404) missing = true;
      if (!response.ok && !missing) throw new Error('Local API unavailable');
      if (!missing) item = (await response.json()) as CatalogItem;
    }
  } catch (error) {
    unavailable = true;
  }
  if (missing) notFound();
  if (unavailable || !item) return <section className={catalogNotice} role="status">
    <h1>{t(team?'Team preview unavailable':'Local catalog unavailable')}</h1>{team?<p>{t('Check the local GraphQL server and filters. Sample data will not be substituted.')}</p>:<p>{t("Start the API with")} <code>npm run dev:api</code> {t("and refresh.")}</p>}
    <a href="/explore">{t('Back to explore')}</a>
  </section>;
  return <article aria-labelledby="detail-title">
    <a href={`/explore?type=${item.type}`}>← {t(item.type === 'event' ? 'Back to events' : 'Back to places')}</a>
    <div className={detailHero}><div><p className={catalogMeta}>{t(item.type === 'event' ? 'FESTIVAL / EVENT' : 'DESTINATION')} · {t(item.region??'Not provided')}</p>
    <h1 id="detail-title" className={title}>{item.title}</h1>
    <p className={description}>{t(team?'Team GraphQL preview · unverified local test records':item.guide?.source==='reviewed-source'?'Reviewed source records, confirm latest information before visiting.':'Illustrative sample only. Dates and descriptions are not verified travel information.')}</p></div>
    <div className={item.type === 'event' ? cardMedia : placeMedia} aria-label="Illustration placeholder, not a real photograph">{t(item.type === 'event' ? 'DISCOVER AN EVENT' : 'DISCOVER A PLACE')}</div></div>
    <section className={catalogCard}>
      <h2>{t(item.type === 'event' ? 'About this event' : 'About this place')}</h2>
      {item.start && <p><strong>{t("Dates:")}</strong> {item.start}{item.end && item.end !== item.start ? ` – ${item.end}` : ''}</p>}
      <p><strong>{t("Region:")}</strong> {t(item.region??'Not provided')}</p>
      <p>{item.guide?.summary || item.description || t('No description available.')}</p>
      {item.guide && <dl>{([['Address',item.guide.address],['Opening hours',item.guide.openingHours],['Admission',item.guide.admission],['Closed',item.guide.closed]] as const).filter(([,value])=>!team||Boolean(value)).map(([label,value])=><div key={label}><dt>{t(label)}</dt><dd>{value||t('Not provided')}</dd></div>)}</dl>}
      {item.description && item.guide?.summary && item.description !== item.guide.summary && <details><summary>{t('Full source description')}</summary><p>{item.description}</p></details>}
    </section>
    {item.guide?.culturalContext && <section className={catalogCard} style={{marginTop:20}}><h2>{t('Cultural visitor guide')}</h2><p>{item.guide.culturalContext}</p><small>{t('General guidance, not a verified venue policy.')}</small></section>}
    {team&&Boolean(item.images?.length)&&<section className={catalogCard}><h2>{t('Image rights metadata')}</h2><p>{t('Images are not loaded in this preview.')}</p><ul>{item.images?.map((image,index)=><li key={image.id}>{index+1}. {t(image.publicNuriType==='Unknown'?'License unknown':image.publicNuriType)}</li>)}</ul></section>}
    <section className={catalogNotice}><h2>{t('Planning your visit')}</h2><p>{t('Maps, bookings, and comments are not connected in this prototype.')}</p></section>
    <a className={action} href="/explore">{t('Explore more')}</a>
  </article>;
}
