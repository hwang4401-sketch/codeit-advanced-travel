import { NextRequest, NextResponse } from 'next/server';
export function GET(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get('lang');
  if (lang !== 'ko' && lang !== 'en') return new NextResponse('Invalid language', { status: 400 });
  let path = '/';
  const referer = request.headers.get('referer');
  if (referer) {
    try {
      const url = new URL(referer);
      const sameHost = url.host === request.headers.get('host') || url.host === request.nextUrl.host;
      // Relative redirects keep the cookie on the same browser origin (including 127.0.0.1).
      // Reject network-path references such as //host and backslash variants.
      if (sameHost && ['http:','https:'].includes(url.protocol) && url.pathname.startsWith('/') &&
          !url.pathname.startsWith('//') && !url.pathname.includes('\\') &&
          url.pathname !== '/language' && !url.pathname.startsWith('/language/')) {
        path = url.pathname + url.search;
      }
    } catch {}
  }
  const response = new NextResponse(null, { status: 303, headers: { Location: path } });
  response.cookies.set('nori_locale', lang, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', httpOnly: true,
    secure: request.nextUrl.protocol === 'https:' });
  return response;
}
