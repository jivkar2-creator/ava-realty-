export default async (request, context) => {
 const u=new URL(request.url);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const response=await context.next();
 if(!response.headers.get('content-type')?.includes('text/html'))return response;
 let html=await response.text();
 let title='AVA Realty | Անշարժ գույք Հայաստանում', description='Անշարժ գույքի առք, վաճառք և վարձակալություն', image='https://avarealty.am/.netlify/functions/social-image';
 const id=u.searchParams.get('id')||u.searchParams.get('property');
 if(id&&/^[0-9a-f-]{36}$/i.test(id)){
 try{const q=await fetch('https://wzacvflbxsqqadurqxsg.supabase.co/rest/v1/properties?select=title,address,images,property_code&id=eq.'+encodeURIComponent(id)+'&deleted_at=is.null',{headers:{apikey:'sb_publishable_rAzT28iZ0qnMZcUkOkW6xQ_HfB7rYTb'}});if(q.ok){const [p]=await q.json();if(p){title=p.title||p.address||title;description=[p.address,p.property_code?'Կոդ՝ '+p.property_code:''].filter(Boolean).join(' · ')||description;const photo=p.images?.find(x=>typeof x==='string'&&x.startsWith('https://'));if(photo)image=photo;}}}catch{}
 }
 html=html.replace(/<meta\s+property=["']og:[^>]+>/gi,'');
 const tags=Object.entries({'og:type':'website','og:title':title,'og:description':description,'og:url':u.href,'og:image':image}).map(([k,v])=>'<meta property="'+k+'" content="'+esc(v)+'">').join('');
 if(/<head[^>]*>/i.test(html))html=html.replace(/<head[^>]*>/i,m=>m+tags);else html=html.replace(/<html[^>]*>/i,m=>m+'<head>'+tags+'</head>');
 const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('content-encoding');headers.delete('etag');return new Response(html,{status:response.status,headers});
};