import social from '../netlify/edge-functions/social.js';
import sitemap from '../netlify/edge-functions/sitemap.js';
import catalog from '../netlify/edge-functions/catalog.js';

// Only the preview branch uses this adapter. Keep canonical URLs on avarealty.am.
export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  if (!['GET','HEAD'].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  let response;
  if (path === '/sitemap.xml') response = await sitemap();
  else if (path.startsWith('/homes/')) response = await catalog(request);
  else if (['/', '/index.html', '/property', '/property.html'].includes(path)) {
    // Pages redirects .html to the extensionless asset. The shared renderer expects .html.
    if (path === '/property') url.pathname = '/property.html';
    response = await social(new Request(url.toString()), {
      next: () => context.next()
    });
  } else return context.next();
  const headers = new Headers(response.headers);
  headers.delete('Netlify-CDN-Cache-Control');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return new Response(request.method === 'HEAD' ? null : response.body, {
    status: response.status, headers
  });
}
