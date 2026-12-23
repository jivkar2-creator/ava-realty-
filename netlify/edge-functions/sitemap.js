import {origin,listings,groupKeys,languages,catalog,detailPath,esc} from './lib/homes.js';
export default async ()=>{
 try{
  const rows=await listings('id,address,type,appliances');
  const groups=new Set(rows.flatMap(groupKeys));
  const urls=['/'];
  for(let i=0;i<languages.length;i++){
   urls.push(catalog(i));
   for(const group of groups)urls.push(catalog(i,group));
   for(const row of rows)urls.push(detailPath(row.id,i));
  }
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(path=>'<url><loc>'+esc(origin+path)+'</loc></url>').join('')+'</urlset>';
  return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'}});
 }catch{return new Response('Sitemap temporarily unavailable',{status:503,headers:{'Retry-After':'300'}})}
};
