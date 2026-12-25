import {languages,nav,detailPath,catalog,alternates,facts,schema,query,json,uuid,places} from './lib/homes.js';
export default async (request, context) => {
 const u=new URL(request.url);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const response=await context.next();
 if(!response.headers.get('content-type')?.includes('text/html'))return response;
 let html=await response.text();
 let listing=null; let title='Անշարժ գույք Երևանում՝ վաճառք և վարձակալություն | AVA Realty', description='Բնակարաններ, առանձնատներ, հողատարածքներ և կոմերցիոն գույք Երևանում և Հայաստանում։ Վաճառք, վարձակալություն և օրավարձ։ Հեռ․ 093 33 92 00։', image='https://avarealty.am/.netlify/functions/social-image';
 const id=u.searchParams.get('id')||u.searchParams.get('property');
 const detail=u.pathname==='/property.html';
 const l=detail?Math.max(0,languages.indexOf(u.searchParams.get('lang'))):0;
 const valid=id && uuid.test(id);
 let failed=false;
 if(valid){
  try{[listing]=await query('id,title,price,address,rooms,area_sqm,floor,total_floors,description,images,property_code,property_kind,building_type,is_new_build,has_elevator,furniture_type,balcony_type,appliances,window_views,wheelchair_accessible,ceiling_height,parking_type,land_area_sqm,bathrooms,type','id=eq.'+id);}
  catch{failed=true}
 }
 if(!detail){
  html=html.replace('<footer>',()=>'<div class="wrap" style="color:#173d32;background:#f7f6f0;padding:8px 18px">'+nav(0,i=>catalog(i))+'</div><footer>');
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
  const f=facts(p,l), path=i=>detailPath(id,i);
  title=f.title;
  description=f.desc;
  const photo=f.photos[0];
  if(photo)image=photo;
  if(detail){
   const floor=p.floor!=null?[p.floor+'/'+(p.total_floors||'')+' հարկ','Этаж '+p.floor,'Floor '+p.floor][l]:'';
   const details=[p.address,f.rooms,f.size,floor,f.code].filter(Boolean).join(' · ');
   const data={...p,displayTitle:title,displayDetails:details};
   const links=nav(l,path)+(f.k?'<a style="color:#185541" href="'+catalog(l,f.k)+'">'+places[f.k][l]+'</a>':'');
   const preview=links+'<article id="status"><h1>'+esc(title)+'</h1><p>'+esc(details)+'</p>'+
    (photo?'<img fetchpriority="high" src="'+esc(photo)+'" alt="'+esc(title)+'">':'')+
    '<h2>'+esc(p.price)+'</h2><p lang="hy" style="white-space:pre-wrap">'+esc(p.description)+'</p></article>'+
    '<script id="listing-data" type="application/json">'+json(data)+'</script>';
   if(l){
    const labels=[
     ['Գլխավոր էջ','Главная','Home'],['Բնակարանի լուսանկար','Фото объекта','Property photo'],
     ['Զանգահարել','Позвонить','Call'],['Պատճենել հղումը','Копировать ссылку','Copy link'],
     ['Մեծացված լուսանկար','Увеличенное фото','Enlarged photo'],['Փակել','Закрыть','Close'],
     ['Նախորդ նկար','Предыдущее фото','Previous photo'],['Հաջորդ նկար','Следующее фото','Next photo'],
     ['Շենքի տեսակ','Тип здания','Building type'],['Նորակառույց','Новостройка','New build'],
     ['Վերելակ','Лифт','Elevator'],['Կահույք','Мебель','Furniture'],['Պատշգամբ','Балкон','Balcony'],
     ['Առաստաղի բարձրություն','Высота потолка','Ceiling height'],['Ավտոկայանատեղի','Парковка','Parking'],
     ['Հողատարածք (քմ)','Участок (м²)','Land (m²)'],['Սանհանգույցներ','Санузлы','Bathrooms'],
     ['Անվասայլակի հասանելիություն','Доступно для колясок','Wheelchair access'],
     ['Հարմարություն','Удобства','Feature'],['Տեսարան','Вид','View'],['Այո','Да','Yes'],['Ոչ','Нет','No']
    ];
    html=html.replace('<html lang="hy">','<html lang="'+languages[l]+'">').replace('id="specs" lang="hy"','id="specs"');
    for(const row of labels)html=html.replaceAll(row[0],row[l]);
   }
   html=html.replace(/<p id="status">[^<]*<\/p>/,()=>preview);
   html=html.replace('</head>',()=>alternates(path)+'<script type="application/ld+json">'+schema(p,l,f)+'</script></head>');
  }
 const canonical='https://avarealty.am'+path(l);
 html=html.replace(/<title[^>]*>[\s\S]*?<\/title>/i,()=>'<title>'+esc(title+' | AVA Realty')+'</title>');
 html=html.replace(/<meta\s+name=["']description["'][^>]*>/gi,'').replace(/<link\s+rel=["']canonical["'][^>]*>/gi,'');
 const extra='<meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(canonical)+'">';
 if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,m=>m+extra);else html=html.replace(/<html[^>]*>/i,m=>m+'<head>'+extra).replace(/<style|<header|<body/i,m=>'</head>'+m);
 }
 html=html.replace(/<meta\s+property=["']og:[^>]+>/gi,'');
 const tags=Object.entries({'og:type':'website','og:title':title,'og:description':description,'og:url':listing?'https://avarealty.am'+detailPath(id,l):'https://avarealty.am/','og:image':image,'og:image:secure_url':image,'og:site_name':'AVA Realty'}).map(([k,v])=>'<meta property="'+k+'" content="'+esc(v)+'">').join('');
 if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,m=>m+tags);else html=html.replace(/<html[^>]*>/i,m=>m+'<head>'+tags+'</head>');
 const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('content-encoding');headers.delete('etag');if(detail)headers.set('Cache-Control','no-store');
 if(detail && failed)headers.set('Retry-After','120');
 return new Response(html,{status:detail && failed?503:response.status,headers});
};
