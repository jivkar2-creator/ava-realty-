const crypto=require('node:crypto');
const reply=(statusCode,data)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify(data)});
exports.handler=async(event)=>{
if(event.httpMethod!=='GET')return reply(405,{error:'Method not allowed'});
const auth=event.headers.authorization||event.headers.Authorization||'';
if(!/^Bearer [^ ]+$/.test(auth))return reply(401,{error:'Unauthorized'});
try{
const u=await fetch('https://wzacvflbxsqqadurqxsg.supabase.co/auth/v1/user',{headers:{apikey:'sb_publishable_rAzT28iZ0qnMZcUkOkW6xQ_HfB7rYTb',Authorization:auth}});
if(!u.ok||(await u.json()).id!=='3a3d74aa-3969-4365-b1b9-7a7c726d4685')return reply(403,{error:'Forbidden'});
const a=JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON||'{}'),p=process.env.GA4_PROPERTY_ID;
if(!a.private_key||!a.client_email||!/^\d+$/.test(p||''))return reply(503,{error:'Analytics configuration missing'});
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url'),now=Math.floor(Date.now()/1000);
const jwt=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iss:a.client_email,scope:'https://www.googleapis.com/auth/analytics.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
const assertion=jwt+'.'+crypto.sign('RSA-SHA256',Buffer.from(jwt),a.private_key).toString('base64url');
const t=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});
if(!t.ok)return reply(502,{error:'Google authentication failed'});
const token=(await t.json()).access_token;
async function report(method,body){const res=await fetch('https://analyticsdata.googleapis.com/v1beta/properties/'+p+':'+method,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!res.ok)throw Error('Analytics API '+res.status);return (await res.json()).rows||[]}
const metrics=[{name:'screenPageViews'},{name:'activeUsers'}];
const [today,month,week,live,countries,pages,all,events,daily]=await Promise.all([
report('runReport',{dateRanges:[{startDate:'today',endDate:'today'}],metrics}),
report('runReport',{dateRanges:[{startDate:'30daysAgo',endDate:'today'}],metrics}),
report('runReport',{dateRanges:[{startDate:'6daysAgo',endDate:'today'}],metrics}),
report('runRealtimeReport',{metrics:[{name:'activeUsers'}]}),
report('runReport',{dateRanges:[{startDate:'6daysAgo',endDate:'today'}],dimensions:[{name:'country'}],metrics:[{name:'activeUsers'}],orderBys:[{metric:{metricName:'activeUsers'},desc:true}],limit:20}),
report('runReport',{dateRanges:[{startDate:'6daysAgo',endDate:'today'}],dimensions:[{name:'pagePathPlusQueryString'}],metrics:[{name:'screenPageViews'}],dimensionFilter:{filter:{fieldName:'pagePathPlusQueryString',stringFilter:{matchType:'BEGINS_WITH',value:'/property.html'}}},orderBys:[{metric:{metricName:'screenPageViews'},desc:true}],limit:20}),
report('runReport',{dateRanges:[{startDate:'2020-01-01',endDate:'today'}],metrics:[{name:'screenPageViews'}]}),
report('runReport',{dateRanges:[{startDate:'28daysAgo',endDate:'yesterday'}],metrics:[{name:'eventCount'}]}),
report('runReport',{dateRanges:[{startDate:'6daysAgo',endDate:'today'}],dimensions:[{name:'date'}],metrics:[{name:'screenPageViews'}],orderBys:[{dimension:{dimensionName:'date'}}]})]);
const n=(r,i=0)=>Number(r[0]?.metricValues?.[i]?.value||0),rows=r=>r.map(x=>({name:x.dimensionValues[0].value,count:Number(x.metricValues[0].value)}));
return reply(200,{daily:rows(daily),eventCount:n(events),allViews:n(all),todayViews:n(today),todayUsers:n(today,1),monthViews:n(month),weekViews:n(week),weekUsers:n(week,1),live:n(live),countries:rows(countries),pages:rows(pages)});
}catch(e){return reply(502,{error:/^Analytics API \d+$/.test(e.message)?e.message:'Analytics connection failed'});}
};