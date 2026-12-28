import { style } from '@vanilla-extract/css';

const ink = '#18312e';
export const shell = style({ margin: 0, background: '#fff', color: ink, fontFamily: 'system-ui, sans-serif' });
export const skipLink = style({ position: 'absolute', top: -100, left: 16, zIndex: 10, padding: '12px 18px', background: '#155f50', color: 'white', selectors: { '&:focus': { top: 12 } } });
export const header = style({ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 24, alignItems: 'center', padding: '20px 5%', borderBottom: '1px solid #e5e5e5',
  '@media': { '(max-width: 600px)': { gridTemplateColumns: '1fr auto', gap: '12px 16px', padding: '14px 5%' } } });
export const brand = style({ fontWeight: 800, fontSize: 30, color: '#155f50', textDecoration: 'none' });
export const nav = style({ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center',
  '@media': { '(max-width: 600px)': { gridColumn: '1 / -1', gridRow: 2, justifyContent: 'flex-start', gap: 20 } } });
export const navItem = style({ color: ink, textDecoration: 'none', fontWeight: 650, whiteSpace: 'nowrap', padding: '6px 0',
  selectors: { '&:hover': { color:'#155f50', textDecoration:'underline' }, '&:focus-visible': { outline:'3px solid #155f50', outlineOffset:3 } } });
export const languageNav = style({ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'flex-end', whiteSpace:'nowrap',
  '@media': { '(max-width: 600px)': { gridColumn: 2, gridRow: 1 } } });
export const languageLink = style([navItem,{fontSize:14, selectors: { '&[aria-current="page"]': { color:'#155f50', textDecoration:'underline', textUnderlineOffset:4 } } }]);
export const main = style({ maxWidth: 1280, margin: '0 auto', padding: '32px 5%' });
export const hero = style({ background: '#f1f4ed', borderRadius: 28, padding: 'clamp(36px, 8vw, 100px)', minHeight: 360 });
export const eyebrow = style({ color: '#417c68', fontSize: 12, letterSpacing: '0.16em', fontWeight: 800 });
export const title = style({ maxWidth: 750, fontSize: 'clamp(40px, 6vw, 76px)', lineHeight: 1.1, letterSpacing: '-0.05em', wordBreak:'keep-all', overflowWrap:'anywhere' });
export const description = style({ maxWidth: 540, lineHeight: 1.8, color: '#526a61' });
export const action = style({ display: 'inline-block', marginTop: 22, padding: '14px 24px', borderRadius: 40, background: '#155f50', color: '#fff', textDecoration: 'none', fontWeight: 700 });
export const catalogMeta = style({ color: '#417c68', fontSize: 12, fontWeight: 800, letterSpacing: '0.1em' });
export const catalogToolbar = style({ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', margin: '24px 0' });
export const catalogFilters = style([catalogToolbar,{ '@media': { '(max-width: 600px)': {
  display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:12,alignItems:'end' } } }]);
export const catalogGrid = style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))', gap: 20, marginTop: 24 });
export const catalogCard = style({ border: '1px solid #dce8e2', borderRadius: 20, padding: 24, background: '#f8faf7', lineHeight: 1.6 });
export const catalogNotice = style({ padding: 24, background: '#fff6e8', border: '1px solid #e8d8b8', borderRadius: 16, marginTop: 28 });
export const cardMedia = style({ display: 'grid', placeItems: 'center', aspectRatio: '4 / 3', borderRadius: 20, background: 'linear-gradient(135deg, #d5e9e1 0%, #a7c9c4 48%, #577e7d 100%)', color: '#234f4b', fontWeight: 800, letterSpacing: '0.14em', fontSize: 13, overflow: 'hidden' });
export const placeMedia = style([cardMedia, { background: 'linear-gradient(135deg, #f3dfc3 0%, #d9c4ad 48%, #a3a69b 100%)', color: '#65513b' }]);
export const cardBody = style({ padding: '16px 4px 10px' });
export const cardLink = style({ color: '#18312e', textDecoration: 'none', selectors: { '&:hover': { textDecoration: 'underline' }, '&:focus-visible': { outline: '3px solid #155f50', outlineOffset: 5, borderRadius: 4 } } });
export const cardTitle = style({ fontSize: 20, lineHeight: 1.35, letterSpacing: '-0.025em', margin: '8px 0', overflowWrap:'anywhere' });
export const searchField = style({ display: 'flex', flexDirection: 'column', gap: 8, minWidth:0, fontSize: 13, fontWeight: 700 });
export const searchFieldWide = style([searchField,{'@media': { '(max-width: 600px)': { gridColumn:'1 / -1' } } }]);
export const searchInput = style({ border: '1px solid #cbd8d2', borderRadius: 14, padding: '13px 16px', fontSize: 15, minWidth: 180, maxWidth:'100%', boxSizing:'border-box', background: '#fff', color: '#18312e', '@media': { '(max-width: 600px)': { minWidth:0, width:'100%',padding:'12px 10px' } } });
export const searchButton = style({ border: 0, borderRadius: 14, padding: '14px 22px', background: '#155f50', color: '#fff', fontWeight: 800, cursor: 'pointer', alignSelf: 'end' });
export const tabLink = style({ borderRadius: 24, border: '1px solid #d5e3dc', padding: '12px 18px', color: '#155f50', textDecoration: 'none', fontWeight: 700, selectors: { '&[aria-current="page"]': { background: '#155f50', color: '#fff' } } });
export const detailHero = style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 30, alignItems: 'center', margin: '32px 0' });
export const heroLayout = style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))', alignItems: 'center', gap: 44 });
export const heroPanel = style({ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 10, marginBottom: 10 });
export const sectionWrap = style({ margin: '70px 0' });
export const sectionHeading = style({ fontSize: 'clamp(28px, 4vw, 44px)', letterSpacing: '-0.04em', marginTop: 8 });
export const featureGrid = style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 24 });
export const featureCard = style({ padding: 22, border: '1px solid #e0e9e4', borderRadius: 24, lineHeight: 1.65, background: '#fff' });
export const statsStrip = style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 28, padding: 32, background: '#f1f4ed', borderRadius: 24, marginBottom: 60 });
