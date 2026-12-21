import { hero, eyebrow, title, description, action } from './styles.css';

export default function HomePage() {
  return <section className={hero} aria-labelledby="hero-title"><p className={eyebrow}>YOUR JOURNEY, YOUR WAY · KOREA</p><h1 className={title} id="hero-title">Every journey starts with curiosity.</h1><p className={description}>Explore festivals and destinations across Korea. This is a prototype using sample content, not a booking service.</p><a className={action} href="/explore">Explore Korea</a></section>;
}
