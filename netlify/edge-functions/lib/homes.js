export const origin='https://avarealty.am';
export const languages=['hy','ru','en'];
export const places={
 kentron:['Կենտրոն','Кентрон','Kentron'],arabkir:['Արաբկիր','Арабкир','Arabkir'],
 'nor-nork':['Նոր Նորք','Нор Норк','Nor Nork'],ajapnyak:['Աջափնյակ','Ачапняк','Ajapnyak'],
 'malatia-sebastia':['Մալաթիա-Սեբաստիա','Малатия-Себастия','Malatia-Sebastia'],
 davtashen:['Դավթաշեն','Давташен','Davtashen'],shengavit:['Շենգավիթ','Шенгавит','Shengavit'],
 avan:['Ավան','Аван','Avan'],erebuni:['Էրեբունի','Эребуни','Erebuni'],
 'kanaker-zeytun':['Քանաքեռ-Զեյթուն','Канакер-Зейтун','Kanaker-Zeytun'],
 'nork-marash':['Նորք-Մարաշ','Норк-Мараш','Nork-Marash'],nubarashen:['Նուբարաշեն','Нубарашен','Nubarashen'],
 dilijan:['Դիլիջան','Дилижан','Dilijan'],dzoraghbyur:['Ձորաղբյուր','Дзорахбюр','Dzoraghbyur'],
 zovuni:['Զովունի','Зовуни','Zovuni'],jrvezh:['Ջրվեժ','Джрвеж','Jrvezh']
};
const regions={'Երևան':['Երևան','Ереван','Yerevan'],'Կոտայք':['Կոտայք','Котайк','Kotayk'],'Տավուշ':['Տավուշ','Тавуш','Tavush']};
export const deals={sale:['Վաճառք','Продажа','For sale'],rent:['Վարձակալություն','Аренда','For rent'],daily:['Օրավարձ','Посуточно','Daily rental']};
const kinds={apartment:['Բնակարան','Квартира','Apartment'],house:['Առանձնատուն','Дом','House'],new_build:['Նորակառույց','Новостройка','New build'],land:['Հողատարածք','Участок','Land'],commercial:['Կոմերցիոն տարածք','Коммерческая недвижимость','Commercial property']};
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const json=x=>JSON.stringify(x).replace(/</g,'\\u003c');
export const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export const locationKey=p=>Object.keys(places).find(k=>places[k][0]===p.address?.split(',')[1]?.trim());
export const closed=p=>p.appliances?.some?.(a=>/^Կարգավիճակ: (Վաճառվել է|Վարձակալվել է)$/.test(a));
export const detailPath=(id,l)=>'/property.html?id='+id+(l?'&lang='+languages[l]:'');
export const catalog=(l,k='',type='')=>'/homes/'+[languages[l],k,type].filter(Boolean).join('/');
export const alternates=path=>languages.map((lang,i)=>'<link rel="alternate" hreflang="'+lang+'" href="'+esc(origin+path(i))+'">').join('');
function compactText(value){return String(value??'').replace(/\s+/g,' ').trim();}
function snippet(value,max=180){
 const text=compactText(value);
 if(text.length<=max)return text;
 const boundary=text.lastIndexOf(' ',max-1);
 return text.slice(0,boundary>max*.75?boundary:max-1).replace(/[·,։.:;\s]+$/,'')+'…';
}
export function facts(p,l){
 const parts=compactText(p.address).split(',').map(x=>x.trim()).filter(Boolean);
 const k=locationKey(p),city=regions[parts[0]]?.[l]||parts[0];
 const location=[places[k]?.[l],city,...(!k?parts.slice(1,2):[])].filter(Boolean).join(', ');
 const street=parts.slice(k?2:1).join(', ');
 const fullLocation=[street,places[k]?.[l],city].filter(Boolean).join(', ');
 const kind=kinds[p.property_kind]?.[l]||['Անշարժ գույք','Недвижимость','Property'][l];
 const isClosed=closed(p);
 const type=isClosed?(p.type==='sale'?['Վաճառվել է','Продано','Sold']:['Վարձակալվել է','Сдано','Rented'])[l]:deals[p.type]?.[l];
 const size=+p.area_sqm>0?p.area_sqm+[' քմ',' м²',' m²'][l]:'';
 const rooms=+p.rooms>0?[p.rooms+' սենյակ','Комнат: '+p.rooms,p.rooms+(+p.rooms===1?' room':' rooms')][l]:'';
 const code=p.property_code?'№'+p.property_code:'';
 const hyKind=({apartment:'բնակարան',house:'առանձնատուն',new_build:'նորակառույց գույք',land:'հողատարածք',commercial:'կոմերցիոն տարածք'})[p.property_kind]||'անշարժ գույք';
 const hyAction=isClosed?type:({sale:'Վաճառվում է',rent:'Վարձով է տրվում',daily:'Օրավարձով է տրվում'})[p.type];
 const hasRooms=+p.rooms>0 && p.property_kind!=='land';
 const hyTitle=[hyAction,hasRooms?p.rooms+' սենյականոց':'',hyKind].filter(Boolean).join(' ');
 const ruAction=isClosed?type+':':({sale:'Продаётся',rent:'Сдаётся',daily:'Посуточно сдаётся'})[p.type];
 const ruTitle=[ruAction,hasRooms?p.rooms+'-комн.':'',kind.toLowerCase()].filter(Boolean).join(' ');
 const enTitle=[hasRooms?p.rooms+'-room':'',kind.toLowerCase(),type?.toLowerCase()].filter(Boolean).join(' ');
 const subject=[hyTitle,ruTitle,enTitle.charAt(0).toUpperCase()+enTitle.slice(1)][l];
 const title=subject+(fullLocation?['՝ ', ', ', ' in '][l]+fullLocation:'')+(size?' · '+size:'');
 const floor=p.floor!=null&&p.floor!==''?[p.floor+(+p.total_floors>0?'/'+p.total_floors:'')+' հարկ','Этаж '+p.floor+(+p.total_floors>0?' из '+p.total_floors:''),'Floor '+p.floor+(+p.total_floors>0?' of '+p.total_floors:'')][l]:'';
 const price=compactText(p.price);
 const amenities=[p.has_elevator===true?['Վերելակ','Лифт','Elevator'][l]:'',p.is_new_build===true?['Նորակառույց','Новостройка','New build'][l]:''].filter(Boolean);
 const desc=snippet([title,price,floor,...amenities,l===0?compactText(p.description):''].filter(Boolean).join(' · '));
 const photos=Array.isArray(p.images)?p.images.filter(x=>typeof x==='string'&&x.startsWith('https://')):[];
 return {title,desc,photos,k,kind,location,type,rooms,size,code};
}
export function schema(p,l,f){
 const kind=({house:'House',apartment:'Apartment'})[p.property_kind]||'Place';
 return json({'@context':'https://schema.org','@type':'RealEstateListing',name:f.title,description:f.desc,url:origin+detailPath(p.id,l),inLanguage:languages[l],image:f.photos,
 mainEntity:{'@type':kind,name:f.kind,address:p.address,...(kind!=='Place'&&p.area_sqm?{floorSize:{'@type':'QuantitativeValue',value:Number(p.area_sqm),unitCode:'MTK'}}:{}),...(kind!=='Place'&&p.rooms?{numberOfRooms:Number(p.rooms)}:{})}});
}
export async function query(fields,params){
 const url='https://wzacvflbxsqqadurqxsg.supabase.co/rest/v1/properties?deleted_at=is.null&select='+fields+'&'+params;
 const r=await fetch(url,{headers:{apikey:'sb_publishable_rAzT28iZ0qnMZcUkOkW6xQ_HfB7rYTb'},signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw Error('Listing query failed');
 return r.json();
}
export async function listings(fields){
 const rows=[];
 for(let offset=0;offset<16000;offset+=500){
  const batch=await query(fields,'order=created_at.desc,id.asc&offset='+offset+'&limit=500');
  rows.push(...batch.filter(p=>uuid.test(p.id)));
  if(batch.length<500)return rows;
 }
 throw Error('Split oversized directory before serving');
}
export const groupKeys=p=>{
 const k=locationKey(p);
 return !k||closed(p)?[]:[k,...(Object.hasOwn(deals,p.type)?[k+'/'+p.type]:[])];
};
export function nav(l,path){
 return '<nav style="display:flex;gap:16px;flex-wrap:wrap;padding:12px 0;align-items:center"><a href="'+catalog(l)+'">'+['Գույք ըստ համայնքի','По районам','Browse by area'][l]+'</a>'+languages.map((lang,i)=>'<a hreflang="'+lang+'" href="'+esc(path(i))+'">'+['Հայ','Рус','EN'][i]+'</a>').join('')+'</nav>';
}
