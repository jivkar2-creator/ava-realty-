import livePages from '../cloudflare/live-pages.js';
import social from '../netlify/edge-functions/social.js';
import sitemap from '../netlify/edge-functions/sitemap.js';
import catalog from '../netlify/edge-functions/catalog.js';

import {ownerReport} from '../cloudflare/services.js';
export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const env=context.env||{};
  const live=url.hostname==='avarealty.am';
  if(url.hostname==='www.avarealty.am'){
    url.hostname='avarealty.am';return Response.redirect(url.toString(),308);
  }
  // Live traffic uses the canonical host. Every pages.dev alias stays in preview mode.
  const route=path==='/index.html'?'/':path.replace(/\.html$/,'');
  function servePage(){
    if(!live)return context.next();
    if(Object.hasOwn(livePages,route)){
      return new Response(livePages[route],{headers:{
        'Content-Type':route==='/robots.txt'?'text/plain; charset=utf-8':'text/html; charset=utf-8',
        'Cache-Control':'no-store'
      }});
    }
    if(['/favicon.svg','/ava-social.png','/ava-social.svg'].includes(path))return context.next();
    if(path==='/favicon.ico')return Response.redirect(new URL('/favicon.svg',url).href,302);
    return new Response('Not found',{status:404});
  }
  if(path==='/api/analytics'||path==='/api/facebook'){
    const service=path.slice(5);
    if(request.method!=='GET' && !(live&&service==='facebook'&&request.method==='POST')){
      return new Response(null,{status:405});
    }
    return ownerReport(request,env,service);
  }
  if (!['GET','HEAD'].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  let response;
  if(path==='/.netlify/functions/social-image'){
    url.pathname='/ava-social.png';url.search='';
    return Response.redirect(url.toString(),302);
  }
  if (path === '/sitemap.xml') response = await sitemap();
  else if (path.startsWith('/homes/')) response = await catalog(request);
  else if (['/', '/index.html', '/property', '/property.html'].includes(path)) {
    // Pages redirects .html to the extensionless asset. The shared renderer expects .html.
    if (path === '/property') url.pathname = '/property.html';
    response = await social(new Request(url.toString()), {
      next: servePage
    });
  } else response=await servePage();
  const headers = new Headers(response.headers);
  headers.delete('Netlify-CDN-Cache-Control');
  if(live)headers.delete('X-Robots-Tag');
  if(!live || /^\/(admin|listing-review|facebook-admin)(\.html)?\/?$/.test(path)){
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  if(/^\/(admin|admin-test|listing-review|facebook-admin)(\.html)?\/?$/.test(path))headers.set('Cache-Control','private, no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return new Response(request.method === 'HEAD' ? null : response.body, {
    status: response.status, headers
  });
}
