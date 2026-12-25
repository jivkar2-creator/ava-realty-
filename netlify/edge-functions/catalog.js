import {origin,languages,places,deals,catalog,detailPath,esc,json,alternates,nav,facts,listings,groupKeys,closed} from './lib/homes.js';
export const config={path:'/homes/*'};
const css=`
*{box-sizing:border-box}body{margin:0;background:#f7f6f0;color:#153d31;font:16px/1.55 system-ui}
main,header div{max-width:1100px;margin:auto;padding:16px 5%}header{background:#163e32;color:white}
header div,.links{display:flex;align-items:center;flex-wrap:wrap;gap:12px}header div{justify-content:space-between}
a{color:inherit;text-underline-offset:4px}header b{letter-spacing:2px;color:#f2d895}
h1{font-size:clamp(24px,4vw,36px);line-height:1.25}h2{font-size:18px;margin:10px 0}
.links a{display:inline-block;padding:7px 14px;border:1px solid #adbbaf;border-radius:24px;text-decoration:none}
.links a:hover,.links [aria-current]{background:#163e32;color:white}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:20px;margin:28px 0}
section a{max-width:460px;background:white;overflow:hidden;border-radius:14px;text-decoration:none;box-shadow:0 4px 16px #1232}
section a:hover{box-shadow:0 5px 22px #1434}img{width:100%;height:auto;aspect-ratio:1.55;object-fit:cover}
article{padding:12px 18px 20px}strong{font-size:21px}small{color:#53685a}
`;
export default async function(request){
 const parts=new URL(request.url).pathname.replace(/\/$/,'').split('/');
 const [,,lang,k='',type='']=parts,l=languages.indexOf(lang);
 const missing=()=>new Response('AVA Realty · 404',{status:404});
 if(parts.length>5||l<0||(k&&!Object.hasOwn(places,k))||(type&&(!k||!Object.hasOwn(deals,type))))return missing();
 let all;
 try{all=await listings('id,type,address,property_kind,property_code,price,rooms,area_sqm,appliances,images')}
 catch{return new Response('Temporarily unavailable',{status:503,headers:{'Retry-After':'120'}})}
 const groups=new Map();
 for(const p of all)for(const key of groupKeys(p))groups.set(key,(groups.get(key)||0)+1);
 const key=k+(type?'/'+type:'');
 const rows=all.filter(p=>key?groupKeys(p).includes(key):!closed(p));
 if(!rows.length&&key)return missing();
 const hyAreas={kentron:'Երևանի Կենտրոնում',arabkir:'Երևանի Արաբկիրում','nor-nork':'Երևանի Նոր Նորքում',ajapnyak:'Երևանի Աջափնյակում','malatia-sebastia':'Երևանի Մալաթիա-Սեբաստիայում',davtashen:'Երևանի Դավթաշենում',shengavit:'Երևանի Շենգավիթում',avan:'Երևանի Ավանում',erebuni:'Երևանի Էրեբունիում','kanaker-zeytun':'Երևանի Քանաքեռ-Զեյթունում','nork-marash':'Երևանի Նորք-Մարաշում',nubarashen:'Երևանի Նուբարաշենում',dilijan:'Դիլիջանում',dzoraghbyur:'Ձորաղբյուրում',zovuni:'Զովունիում',jrvezh:'Ջրվեժում'};
 const ruOutside={dilijan:'в Дилижане',dzoraghbyur:'в Дзорахбюре',zovuni:'в Зовуни',jrvezh:'в Джрвеже'};
 const area=[k?hyAreas[k]:'Հայաստանում',k?(ruOutside[k]||'в районе '+places[k][1]+', Ереван'):'в Армении',k?(places[k][2]+(Object.hasOwn(ruOutside,k)?', Armenia':', Yerevan')):'Armenia'][l];
 const action={
  sale:['Անշարժ գույքի վաճառք','Продажа недвижимости','Property for sale'],
  rent:['Անշարժ գույք վարձով','Аренда недвижимости','Property for rent'],
  daily:['Անշարժ գույք օրավարձով','Посуточная аренда недвижимости','Short-term rentals'],
  all:['Անշարժ գույք','Недвижимость','Real estate']
 }[type||'all'][l];
 const title=action+(l===2?' in ':' ')+area+(!type?['՝ վաճառք և վարձակալություն',' — продажа и аренда',' — sales and rentals'][l]:'');
 const count=rows.length+' '+['հայտարարություն','объявл.','listings'][l];
 const desc=title+['։ ','. ','. '][l]+count+['։ ','. ','. '][l]+['Դիտեք գները, հասցեները և լուսանկարները։','Цены, адреса и фотографии объектов.','Explore prices, addresses and photos.'][l];
 const path=i=>catalog(i,k,type),canonical=origin+path(l);
 const chip=(url,label,n)=>'<a '+(path(l)===url?'aria-current="page" ':'')+'href="'+url+'">'+label+' · '+n+'</a>';
 const links=k?chip(catalog(l,k),['Բոլորը','Все','All'][l],groups.get(k))+Object.keys(deals).filter(d=>groups.has(k+'/'+d)).map(d=>chip(catalog(l,k,d),deals[d][l],groups.get(k+'/'+d))).join(''):
 Object.keys(places).filter(a=>groups.has(a)).map(a=>chip(catalog(l,a),places[a][l],groups.get(a))).join('');
 const items=rows.map((p,i)=>({'@type':'ListItem',position:i+1,url:origin+detailPath(p.id,l)}));
 const cards=rows.map((p,i)=>{
  const f=facts(p,l);
  return '<a href="'+esc(detailPath(p.id,l))+'">'+(f.photos.length?'<img width="480" height="310" '+(i?'loading="lazy"':'fetchpriority="high"')+' decoding="async" src="'+esc(f.photos[0])+'" alt="'+esc(f.title)+'">':'')+
  '<article><small>'+esc([f.type,f.location,f.code].filter(Boolean).join(' · '))+'</small><h2>'+esc([f.kind,f.rooms,f.size].filter(Boolean).join(' · '))+'</h2><strong>'+esc(String(p.price||'').replace(/\B(?=(\d{3})+(?!\d))/g,' '))+'</strong></article></a>';
 }).join('');
 const html=`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${esc(title)} | AVA Realty</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(canonical)}">${alternates(path)}
 <meta property="og:title" content="${esc(title)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:description" content="${esc(desc)}">
 <style>${css}</style><script type="application/ld+json">${json({'@context':'https://schema.org','@type':'CollectionPage',name:title,url:canonical,inLanguage:lang,mainEntity:{'@type':'ItemList',numberOfItems:rows.length,itemListElement:items}})}</script></head>
 <body><header><div><a href="/"><b>AVA REALTY</b></a><a href="tel:+37493339200">+374 93 33 92 00</a></div></header>
 <main>${nav(l,path)}<h1>${esc(title)}</h1><p>${count}</p><div class="links">${links}</div><section>${cards}</section></main></body></html>`;
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=60','Netlify-CDN-Cache-Control':'public, s-maxage=180'}});
}
