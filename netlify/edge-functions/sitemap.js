export default async () => {
 const base='https://avarealty.am';
 const urls=[base+'/'];
 const endpoint='https://wzacvflbxsqqadurqxsg.supabase.co/rest/v1/properties?select=id&deleted_at=is.null&order=id.asc';
 try {
  for(let offset=0;offset<49000;offset+=500){
   const response=await fetch(endpoint+'&limit=500&offset='+offset,{headers:{apikey:'sb_publishable_rAzT28iZ0qnMZcUkOkW6xQ_HfB7rYTb'}});
   if(!response.ok)throw new Error('Listing query failed');
   const rows=await response.json();
   for(const row of rows)if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.id))urls.push(base+'/property.html?id='+row.id);
   if(rows.length<500)break;
  }
 }catch{return new Response('Sitemap temporarily unavailable',{status:503,headers:{'Retry-After':'300'}})}
 return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'}});
};