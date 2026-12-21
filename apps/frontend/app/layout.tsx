import type { Metadata } from 'next';
import { shell, skipLink, header, brand, nav, main } from './styles.css';

export const metadata: Metadata = { title: 'Nori | Explore Korea', description: 'Independent prototype for exploring Korea.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={shell}><a className={skipLink} href="#main-content">Skip to main content</a><header className={header}><a className={brand} href="/">nori.</a><nav className={nav} aria-label="Primary"><a href="/">Home</a><a href="/explore">Explore</a></nav></header><main className={main} id="main-content" tabIndex={-1}>{children}</main></body></html>;
}
