import { NextRequest, NextResponse } from 'next/server';
export function GET(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get('lang');
  if (lang !== 'ko' && lang !== 'en') return new NextResponse('Invalid language', { status: 400 });
  const referer = request.headers.get('referer');
  let path = '/';
  if (referer) { try { const url = new URL(referer); if ((url.host === request.headers.get('host') || (['localhost', '127.0.0.1'].includes(url.hostname) && ['localhost', '127.0.0.1'].includes(request.nextUrl.hostname) && url.port === request.nextUrl.port)) && (url.protocol === 'http:' || url.protocol === 'https:') && !url.pathname.startsWith('/language')) path = url.pathname + url.search; } catch {} }
  const response = NextResponse.redirect(new URL(path, request.url));
  response.cookies.set('nori_locale', lang, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', httpOnly: true });
  return response;
}
