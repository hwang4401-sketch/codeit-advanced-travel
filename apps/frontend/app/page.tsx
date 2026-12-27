import { getLocale, tr } from './i18n';
import { isTeamPreview } from './catalog-preview';
import { action, cardMedia, featureCard, featureGrid, hero, heroLayout, heroPanel, eyebrow, title, description, sectionHeading, sectionWrap, placeMedia, searchButton, searchInput, statsStrip } from './styles.css';

const themes = [
  { label: 'FESTIVALS & EVENTS', heading: 'Find a moment worth the journey', text: 'Browse seasonal event samples and discover what sparks your curiosity.', href: '/explore?type=event', media: cardMedia },
  { label: 'PLACES TO EXPLORE', heading: 'Go somewhere unexpected', text: 'Explore destination samples and build your own ideas for the next trip.', href: '/explore?type=place', media: placeMedia },
];

export default async function HomePage() {
  const locale = await getLocale();
  const team=isTeamPreview();
  const t = (value: string) => tr(locale, value);
  return <>
    <section className={hero} aria-labelledby="hero-title">
      <div className={heroLayout}>
        <div>
          <p className={eyebrow}>{t('NORI · EXPLORE KOREA')}</p>
          <h1 className={title} id="hero-title">{t('The best part of a trip is everything in between.')}</h1>
          <p className={description}>{t('A place to follow your curiosity, find local festivals, and discover destinations across Korea. Your journey, your way.')}</p>
          <form action="/explore" role="search" aria-label="Find a destination">
            <label htmlFor="home-search">{t('Where would you like to go?')}</label>
            <div className={heroPanel}>
              <input className={searchInput} id="home-search" name="q" placeholder={t("Try Seoul or Lantern")} maxLength={100} />
              <button className={searchButton} type="submit">{t('Explore')}</button>
            </div>
          </form>
          <p className={description}>{t(team?'Team GraphQL preview · unverified local test records':'Prototype preview · sample listings only · no reservations')}</p>
        </div>
        <div className={cardMedia} aria-label="Decorative illustrated destination placeholder">{t('THE JOURNEY IS THE DESTINATION')}</div>
      </div>
    </section>
    <section className={sectionWrap} aria-labelledby="discover-heading">
      <p className={eyebrow}>{t('START EXPLORING')}</p>
      <h2 className={sectionHeading} id="discover-heading">{t('Follow what interests you.')}</h2>
      <div className={featureGrid}>{themes.map(theme => <article className={featureCard} key={theme.label}>
        <div className={theme.media} aria-label="Illustrative placeholder, not a real travel photo">{t(theme.label)}</div>
        <p className={eyebrow}>{t(theme.label)}</p>
        <h3>{t(theme.heading)}</h3>
        <p>{t(team?'Browse records from the local GraphQL catalog.':theme.text)}</p>
        <a className={action} href={theme.href}>{t('Discover more')}</a>
      </article>)}</div>
    </section>
    <section className={statsStrip} aria-label="About Nori">
      <div><strong>{t('Explore freely')}</strong><p>{t('No fixed itinerary required.')}</p></div>
      <div><strong>{t('Choose your pace')}</strong><p>{t('Festivals or places — it is up to you.')}</p></div>
      <div><strong>{t('Prototype first')}</strong><p>{t(team?'Team GraphQL preview · unverified local test records':'Local sample data, clearly labeled.')}</p></div>
    </section>
  </>;
}
