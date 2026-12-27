import { getLocale, tr } from './i18n';
import type { Metadata } from 'next';
import { shell, skipLink, header, brand, nav, main } from './styles.css';

export const metadata: Metadata = { title: 'Nori | Explore Korea', description: 'Independent prototype for exploring Korea.' };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return <html lang={locale}><body className={shell}><a className={skipLink} href="#main-content">{tr(locale, "Skip to main content")}</a><header className={header}><a className={brand} href="/">nori.</a><nav className={nav} aria-label="Primary"><a href="/">{tr(locale, "Home")}</a><a href="/explore">{tr(locale, "Explore")}</a><a href="/plan">{tr(locale,"Plan a trip")}</a></nav><nav aria-label="Language"><a href="/language?lang=ko" aria-current={locale === "ko" ? "page" : undefined}>한국어</a> · <a href="/language?lang=en" aria-current={locale === "en" ? "page" : undefined}>English</a></nav></header><main className={main} id="main-content" tabIndex={-1}>{children}</main></body></html>;
}
