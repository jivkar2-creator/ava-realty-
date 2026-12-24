// Cloudflare runtime only. Keep credentials in encrypted Pages bindings.
const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});
export async function ownerReport(request,env,service){
 const auth=request.headers.get('Authorization')||'';
 if(!/^Bearer [^ ]+$/.test(auth))return reply(401,{error:'Unauthorized'});
 try {
 const u=await fetch('https://wzacvflbxsqqadurqxsg.supabase.co/auth/v1/user',{redirect:'error',signal:AbortSignal.timeout(8000),headers:{apikey:'sb_publishable_rAzT28iZ0qnMZcUkOkW6xQ_HfB7rYTb',Authorization:auth}});
if(!u.ok||(await u.json()).id!=='3a3d74aa-3969-4365-b1b9-7a7c726d4685')return reply(403,{error:'Forbidden'});
 if(service==='analytics')return await analytics(env);
 return await facebook(request,env);
 }catch{return reply(502,{error:'Service unavailable'})}
}
function base64url(bytes){
 return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
async function analytics(env){
 const a=JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON||'{}'),p=env.GA4_PROPERTY_ID;
 if(!a.private_key||!a.client_email||!/^\d+$/.test(p||''))return reply(503,{error:'Analytics configuration missing'});
 const bytes=new TextEncoder();
 const enc=x=>base64url(bytes.encode(JSON.stringify(x))),now=Math.floor(Date.now()/1000);
 const jwt=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iss:a.client_email,scope:'https://www.googleapis.com/auth/analytics.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
 const der=Uint8Array.from(atob(a.private_key.replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey('pkcs8',der,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const signature=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,bytes.encode(jwt));
 const assertion=jwt+'.'+base64url(new Uint8Array(signature));
 const t=await fetch('https://oauth2.googleapis.com/token',{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});
if(!t.ok)return reply(502,{error:'Google authentication failed'});
const token=(await t.json()).access_token;
async function report(method,body){const res=await fetch('https://analyticsdata.googleapis.com/v1beta/properties/'+p+':'+method,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!res.ok)throw Error('Analytics API '+res.status);return (await res.json()).rows||[]}
const metrics=[{name:'screenPageViews'},{name:'activeUsers'}];
const [today,month,week,live,countries,pages,all,events,daily]=await Promise.all([
report('runReport',{dateRanges:[{startDate:'today',endDate:'today'}],metrics}),
report('runReport',{dateRanges:[{startDate:'29daysAgo',endDate:'today'}],metrics}),
report('runReport',{dateRanges:[{startDate:'6daysAgo',endDate:'today'}],metrics}),
report('runRealtimeReport',{metrics:[{name:'activeUsers'}]}),
report('runReport',{dateRanges:[{startDate:'6daysAgo',endDate:'today'}],dimensions:[{name:'country'}],metrics:[{name:'activeUsers'}],orderBys:[{metric:{metricName:'activeUsers'},desc:true}],limit:20}),
report('runReport',{dateRanges:[{startDate:'6daysAgo',endDate:'today'}],dimensions:[{name:'pagePathPlusQueryString'}],metrics:[{name:'screenPageViews'}],dimensionFilter:{filter:{fieldName:'pagePathPlusQueryString',stringFilter:{matchType:'BEGINS_WITH',value:'/property'}}},orderBys:[{metric:{metricName:'screenPageViews'},desc:true}],limit:20}),
report('runReport',{dateRanges:[{startDate:'2020-01-01',endDate:'today'}],metrics:[{name:'screenPageViews'}]}),
report('runReport',{dateRanges:[{startDate:'28daysAgo',endDate:'yesterday'}],metrics:[{name:'eventCount'}]}),
report('runReport',{dateRanges:[{startDate:'6daysAgo',endDate:'today'}],dimensions:[{name:'date'}],metrics:[{name:'screenPageViews'}],orderBys:[{dimension:{dimensionName:'date'}}]})]);
const n=(r,i=0)=>Number(r[0]?.metricValues?.[i]?.value||0),rows=r=>r.map(x=>({name:x.dimensionValues[0].value,count:Number(x.metricValues[0].value)}));
return reply(200,{daily:rows(daily),eventCount:n(events),allViews:n(all),todayViews:n(today),todayUsers:n(today,1),monthViews:n(month),weekViews:n(week),weekUsers:n(week,1),live:n(live),countries:rows(countries),pages:rows(pages)});

}
async function facebook(request,env){
 const event={httpMethod:request.method,headers:{origin:request.headers.get('Origin')}};
 if(request.method==='POST'){
   if(event.headers.origin!=='https://avarealty.am')return reply(403,{error:'Forbidden origin'});
   if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply(415,{error:'JSON required'});
   if(Number(request.headers.get('Content-Length'))>4200000)return reply(413,{error:'Body too large'});
   event.body=await request.text();
   if(event.body.length>4200000)return reply(413,{error:'Body too large'});
 }
 const token=env.FACEBOOK_PAGE_ACCESS_TOKEN;
if(!token)return reply(503,{error:'Facebook configuration missing'});
async function graph(path){const r=await fetch('https://graph.facebook.com/v27.0/'+path,{redirect:'error',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)});const d=await r.json();if(!r.ok||d.error)throw new Error('Facebook API '+(d.error?.code||r.status));return d;}
const page=await graph('me?fields=id,name');
if(page.id!=='101533608149651')return reply(403,{error:'Unexpected Facebook Page'});
if(event.httpMethod==='POST'){
if(event.headers.origin!=='https://avarealty.am')return reply(403,{error:'Forbidden origin'});
let body;try{body=JSON.parse(event.body||'{}')}catch{return reply(400,{error:'Invalid JSON'})}
const message=typeof body.message==='string'?body.message.trim():'';
if((!message&&!body.photo)||message.length>10000)return reply(400,{error:'Invalid message'});
let res;
if(body.photo){
if(typeof body.photo!=='string'||body.photo.length>4000000)return reply(400,{error:'Invalid photo size'});
const m=/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(body.photo);
if(!m)return reply(400,{error:'Invalid photo format'});
const bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));
if(bytes.length>3000000||!(m[1]==='jpeg'?bytes[0]===255&&bytes[1]===216:[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)))return reply(400,{error:'Invalid photo'});
const form=new FormData();form.append('source',new Blob([bytes],{type:'image/'+m[1]}),'photo.'+(m[1]==='jpeg'?'jpg':'png'));form.append('message',message);
res=await fetch('https://graph.facebook.com/v27.0/'+page.id+'/photos',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token},body:form,signal:AbortSignal.timeout(20000)});
}else res=await fetch('https://graph.facebook.com/v27.0/'+page.id+'/feed',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({message}),signal:AbortSignal.timeout(8000)});
const data=await res.json();if(!res.ok||data.error)return reply(502,{error:'Facebook publish failed',code:data.error?.code||res.status});
return reply(200,{published:true,id:data.id});
}
const posts=await graph('me/posts?fields=id,message,created_time,permalink_url&limit=10');
return reply(200,{connected:true,page:{id:page.id,name:page.name},posts:posts.data||[]});

}
