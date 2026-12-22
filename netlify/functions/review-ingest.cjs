const { timingSafeEqual } = require('node:crypto');
exports.handler = async (event) => {
 const response=(statusCode,data)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify(data)});
 if(event.httpMethod!=='POST')return response(405,{error:'Method not allowed'});
 const {REVIEW_INGEST_TOKEN,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY}=process.env;
 if(!REVIEW_INGEST_TOKEN||!SUPABASE_URL||!SUPABASE_SERVICE_ROLE_KEY)return response(503,{error:'Not configured'});
 const a=Buffer.from(event.headers.authorization||''),b=Buffer.from('Bearer '+REVIEW_INGEST_TOKEN);
 if(a.length!==b.length||!timingSafeEqual(a,b))return response(401,{error:'Unauthorized'});
 try{
 if(!event.body||event.body.length>200000)return response(400,{error:'Invalid body'});
 const input=JSON.parse(event.body);
 if(!Array.isArray(input)||!input.length||input.length>100)return response(400,{error:'Expected 1–100 listings'});
 const rows=new Map();
 for(const item of input){
 const u=new URL(item.source_url);
 if(u.protocol!=='https:'||!(u.hostname==='list.am'||u.hostname==='www.list.am')||!/^\/item\/\d+\/?$/.test(u.pathname)||typeof item.title!=='string'||!item.title.trim())return response(400,{error:'Invalid listing'});
 const source_url='https://www.list.am'+u.pathname.replace(/\/$/,'');
 const field=(x,n)=>typeof x==='string'?x.slice(0,n):null;
 rows.set(source_url,{source_url,title:item.title.slice(0,500),price:field(item.price,100),location:field(item.location,500),image_url:field(item.image_url,2000)});
 }
 const res=await fetch(SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/review_inbox?on_conflict=source_url',{method:'POST',headers:{apikey:SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify([...rows.values()])});
 return res.ok?response(200,{accepted:rows.size}):response(502,{error:'Database write failed'});
 }catch{return response(400,{error:'Invalid request'});}
};