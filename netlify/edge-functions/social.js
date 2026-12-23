export default async (request, context) => {
 const u=new URL(request.url);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const response=await context.next();
 if(!response.headers.get('content-type')?.includes('text/html'))return response;
 let html=await response.text();
 let listing=null; let title='AVA Realty | Անշարժ գույք Հայաստանում', description='Անշարժ գույքի առք, վաճառք և վարձակալություն', image='https://avarealty.am/.netlify/functions/social-image';
 const id=u.searchParams.get('id')||u.searchParams.get('property');
 const detail=u.pathname==='/property.html';
 const valid=id && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);
 let failed=false;
 if(valid){
  try{
   const q=await fetch('https://wzacvflbxsqqadurqxsg.supabase.co/rest/v1/properties?select=title,address,images,property_code,rooms,area_sqm,price,description&id=eq.'+id+'&deleted_at=is.null',{
    headers:{apikey:'sb_publishable_rAzT28iZ0qnMZcUkOkW6xQ_HfB7rYTb'},signal:AbortSignal.timeout(4000)
   });
   if(!q.ok)throw Error('Listing unavailable');
   [listing]=await q.json();
  }catch{failed=true}
 }
 if(detail && !listing && !failed){
  return new Response('<!doctype html><html lang="hy"><meta charset="utf-8"><title>AVA Realty</title><h1>Հայտարարությունը հասանելի չէ</h1><a href="/">Բոլոր հայտարարությունները</a></html>',{
   status:404,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}
  });
 }
 if(detail && !/<head\b/i.test(html)){
  html=html.replace(/<html\b[^>]*>/i,m=>m+'<head>').replace(/<header\b/i,'</head><body><header');
 }
 if(listing){
  const p=listing;
  const details=[p.address,p.rooms?p.rooms+' սենյակ':'',p.area_sqm?p.area_sqm+' քմ':'',p.property_code?'Կոդ՝ '+p.property_code:''].filter(Boolean).join(' · ');
  title=p.title||p.address||'Հայտարարություն';
  description=[details,p.price,p.description].filter(Boolean).join(' · ').replace(/\s+/g,' ').slice(0,180)||title;
  const photo=Array.isArray(p.images)&&p.images.find(x=>typeof x==='string'&&x.startsWith('https://'));
  if(photo)image=photo;
  if(detail){
   // The existing gallery hides #status once its interactive controls are ready.
   const preview='<article id="status"><h1>'+esc(title)+'</h1><p>'+esc(details)+'</p>'+
    (photo?'<img src="'+esc(photo)+'" alt="'+esc(title)+'">':'')+
    '<h2>'+esc(p.price)+'</h2><p style="white-space:pre-wrap">'+esc(p.description)+'</p></article>';
   html=html.replace(/<p id="status">[^<]*<\/p>/,()=>preview);
  }
 const canonical='https://avarealty.am/property.html?id='+encodeURIComponent(id);
 html=html.replace(/<title[^>]*>[\s\S]*?<\/title>/i,()=>'<title>'+esc(title+' | AVA Realty')+'</title>');
 html=html.replace(/<meta\s+name=["']description["'][^>]*>/gi,'').replace(/<link\s+rel=["']canonical["'][^>]*>/gi,'');
 const extra='<meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(canonical)+'">';
 if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,m=>m+extra);else html=html.replace(/<html[^>]*>/i,m=>m+'<head>'+extra).replace(/<style|<header|<body/i,m=>'</head>'+m);
 }
 html=html.replace(/<meta\s+property=["']og:[^>]+>/gi,'');
 const tags=Object.entries({'og:type':'website','og:title':title,'og:description':description,'og:url':listing?'https://avarealty.am/property.html?id='+encodeURIComponent(id):'https://avarealty.am/','og:image':image,'og:image:secure_url':image,'og:site_name':'AVA Realty'}).map(([k,v])=>'<meta property="'+k+'" content="'+esc(v)+'">').join('');
 if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,m=>m+tags);else html=html.replace(/<html[^>]*>/i,m=>m+'<head>'+tags+'</head>');
 const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('content-encoding');headers.delete('etag');if(detail)headers.set('Cache-Control','no-store');
 if(detail && failed)headers.set('Retry-After','120');
 return new Response(html,{status:detail && failed?503:response.status,headers});
};