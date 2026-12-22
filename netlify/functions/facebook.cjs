const reply=(statusCode,data)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify(data)});
exports.handler=async(event)=>{
if(!['GET','POST'].includes(event.httpMethod))return reply(405,{error:'Method not allowed'});
const auth=event.headers.authorization||event.headers.Authorization||'';
if(!/^Bearer [^ ]+$/.test(auth))return reply(401,{error:'Unauthorized'});
try{
const u=await fetch('https://wzacvflbxsqqadurqxsg.supabase.co/auth/v1/user',{headers:{apikey:'sb_publishable_rAzT28iZ0qnMZcUkOkW6xQ_HfB7rYTb',Authorization:auth}});
if(!u.ok||(await u.json()).id!=='3a3d74aa-3969-4365-b1b9-7a7c726d4685')return reply(403,{error:'Forbidden'});
const token=process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
if(!token)return reply(503,{error:'Facebook configuration missing'});
async function graph(path){const r=await fetch('https://graph.facebook.com/v27.0/'+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)});const d=await r.json();if(!r.ok||d.error)throw new Error('Facebook API '+(d.error?.code||r.status));return d;}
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
const bytes=Buffer.from(m[2],'base64');
if(bytes.length>3000000||!(m[1]==='jpeg'?bytes[0]===255&&bytes[1]===216:bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))))return reply(400,{error:'Invalid photo'});
const form=new FormData();form.append('source',new Blob([bytes],{type:'image/'+m[1]}),'photo.'+(m[1]==='jpeg'?'jpg':'png'));form.append('message',message);
res=await fetch('https://graph.facebook.com/v27.0/'+page.id+'/photos',{method:'POST',headers:{Authorization:'Bearer '+token},body:form,signal:AbortSignal.timeout(20000)});
}else res=await fetch('https://graph.facebook.com/v27.0/'+page.id+'/feed',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({message}),signal:AbortSignal.timeout(8000)});
const data=await res.json();if(!res.ok||data.error)return reply(502,{error:'Facebook publish failed',code:data.error?.code||res.status});
return reply(200,{published:true,id:data.id});
}
const posts=await graph('me/posts?fields=id,message,created_time,permalink_url&limit=10');
return reply(200,{connected:true,page:{id:page.id,name:page.name},posts:posts.data||[]});
}catch(e){return reply(502,{error:/^Facebook API \\d+$/.test(e.message)?e.message:'Facebook connection failed'});}
};