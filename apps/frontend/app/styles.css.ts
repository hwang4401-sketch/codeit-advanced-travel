import { style } from '@vanilla-extract/css';

const ink = '#18312e';
export const shell = style({ margin: 0, background: '#fff', color: ink, fontFamily: 'system-ui, sans-serif' });
export const skipLink = style({ position: 'absolute', top: -100, left: 16, zIndex: 10, padding: '12px 18px', background: '#155f50', color: 'white', selectors: { '&:focus': { top: 12 } } });
export const header = style({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 5%', borderBottom: '1px solid #e5e5e5' });
export const brand = style({ fontWeight: 800, fontSize: 30, color: '#155f50', textDecoration: 'none' });
export const nav = style({ display: 'flex', gap: 24 });
export const main = style({ maxWidth: 1280, margin: '0 auto', padding: '32px 5%' });
export const hero = style({ background: '#f1f4ed', borderRadius: 28, padding: 'clamp(36px, 8vw, 100px)', minHeight: 360 });
export const eyebrow = style({ color: '#417c68', fontSize: 12, letterSpacing: '0.16em', fontWeight: 800 });
export const title = style({ maxWidth: 750, fontSize: 'clamp(40px, 6vw, 76px)', lineHeight: 1.1, letterSpacing: '-0.05em' });
export const description = style({ maxWidth: 540, lineHeight: 1.8, color: '#526a61' });
export const action = style({ display: 'inline-block', marginTop: 22, padding: '14px 24px', borderRadius: 40, background: '#155f50', color: '#fff', textDecoration: 'none', fontWeight: 700 });
export const catalogMeta = style({ color: '#417c68', fontSize: 12, fontWeight: 800, letterSpacing: '0.1em' });
export const catalogToolbar = style({ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', margin: '24px 0' });
export const catalogGrid = style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))', gap: 20, marginTop: 24 });
export const catalogCard = style({ border: '1px solid #dce8e2', borderRadius: 20, padding: 24, background: '#f8faf7', lineHeight: 1.6 });
export const catalogNotice = style({ padding: 24, background: '#fff6e8', border: '1px solid #e8d8b8', borderRadius: 16, marginTop: 28 });
