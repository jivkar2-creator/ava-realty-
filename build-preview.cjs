// Publish only the allowlisted output. Live pages are bundled outside the static directory for the custom host only.
const fs = require('node:fs');
const out = 'cf-preview';
fs.rmSync(out, {recursive:true, force:true});
fs.mkdirSync(out);
const guard = `<meta charset="utf-8"><meta name="robots" content="noindex,nofollow">
<style>#avaChatToggle,#avaChatBox{display:none!important}</style>
<script>
(() => {
  const original = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const request = new Request(input, init);
    if (!['GET','HEAD'].includes(request.method)) {
      return Promise.reject(new Error('Փորձնական տարբերակում ուղարկումն անջատված է'));
    }
    return original(request);
  };
  document.addEventListener('submit', event => {
    if(event.target.id === 'avaRequestForm'){
      event.preventDefault();
      event.stopImmediatePropagation();
      alert('Փորձնական տարբերակում ուղարկումն անջատված է');
    }
  }, true);
})();
</script>`;
for (const page of ['index.html','property.html']) {
  const html = fs.readFileSync(page,'utf8')
    .replace(/<script[^>]*src="https:\/\/www\.googletagmanager\.com[^>]*><\/script>/gi,'')
    .replace('/.netlify/functions/social-image','/ava-social.svg')
    .replace(/<meta charset="utf-8"\s*\/?>/ig,'')
    .replace(page === 'index.html' ? /<head>/i : /<html[^>]*>/i, '$&'+guard);
  if (!html.includes(guard)) throw Error('Missing preview guard');
  fs.writeFileSync(out+'/'+page,html);
}
for (const file of ['favicon.svg','ava-social.svg']) fs.copyFileSync(file,out+'/'+file);
fs.writeFileSync(out+'/_headers','/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n');
fs.writeFileSync(out+'/404.html','404');

// Reuse the actual login controls, listing cards and search on the preview.
// Keep data migrations, private notes and writes out of the reporting page.
const admin = fs.readFileSync('admin.html','utf8');
function part(start,end) {
  const i=admin.indexOf(start), j=admin.indexOf(end,i+start.length);
  if(i<0||j<0) throw Error('Admin template changed: '+start);
  return admin.slice(i,j);
}
const readOnly = `<!doctype html><html lang="hy"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>AVA Realty · Փորձնական որոնում</title>
${part('<style>','</style>')}</style>
<style>[hidden]{display:none!important}.item-main img{width:90px;height:65px;object-fit:cover}#status{padding:8px}#items a{color:#173d32}#adminSearchTop{padding:12px}.trialNav{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:20px}.trialNav a{color:#173d32;padding:8px}#reports{padding:14px;background:#f5f7f4;border-radius:12px;margin-bottom:18px}#closeReport{float:right}#reportBody{overflow-wrap:anywhere}#reportBody button{margin:4px 5px 4px 0}#reportBody table{width:100%;font-size:14px;border-collapse:collapse;background:white}#reportBody td,#reportBody th{text-align:left;padding:11px 8px;border-bottom:1px solid #ddd}#reportBody .bubble{white-space:pre-wrap;background:white;padding:14px;border-radius:10px;margin:6px 0 14px}#reportBody .thread{display:block;text-align:left;width:100%;background:white;color:#173d32;border:1px solid #cadbd1}#reportBody .scroll{overflow:auto}#reportBody h2{padding-top:12px}@media(max-width:560px){main{width:96%}.panel{padding:12px}.trialNav button{font-size:13px;padding:10px}}</style>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script></head>
${part('<body>','<section class="panel" id="setup">')}
<p class="panel">Փորձնական տարբերակ · Նամակներն ու վիճակագրությունը հասանելի են միայն դիտման համար։</p>
<p role="status" id="status"></p>
<section class="panel" ${part('id="auth">','<label style="display:flex;align-items:center;gap:8px;margin:12px 0"><input id="rememberLogin"')}
<button id="login">Մուտք գործել</button></section>
<section id="editor" class="panel" hidden><nav class="trialNav"><button id="openMail">Նամակներ</button><button id="openStats">Վիճակագրություն</button><button id="openGoogle">Google Analytics</button><button id="openFB">Facebook</button><a href="/admin-test" target="_blank" rel="noopener">Փորձնական խմբագրում ↗</a><button id="logout" class="secondary">Դուրս գալ</button></nav>
<section id="reports" hidden><button class="secondary" id="closeReport">Փակել</button><div id="reportBody" aria-live="polite"></div></section>
${part('<section id="adminSearchTop">','<details id="avaTrash"')}</section>
<p id="count" aria-live="polite"></p></section></main>
<script>
${part('const AVA_SUPABASE_URL=', ';')};
${part('const AVA_SUPABASE_KEY=', ';')};
${part('const privateAdmin=', ';')};
const $=id=>document.getElementById(id);
const client=window.supabase.createClient(AVA_SUPABASE_URL,AVA_SUPABASE_KEY,{
 auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'ava-preview-readonly'}
});
${admin.match(/function avaAdminSearch\(\).*/)[0]}
let catalogRows=[], revision=0;
const report=$('reportBody');
function element(tag,text,cls){
 const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;
}
function control(label,callback,cls){
 const el=element('button',label,cls);el.onclick=callback;return el;
}
function closeReport(){
 revision++;report.replaceChildren();$('reports').hidden=true;
}
$('closeReport').onclick=closeReport;
async function display(title,render){
 const current=++revision;
 $('reports').hidden=false;
 report.replaceChildren(element('h2',title),element('p','Բեռնվում է…'));
 try{
  const view=await render();
  if(current===revision)report.replaceChildren(element('h2',title),view);
 }catch{
  if(current===revision)report.replaceChildren(element('h2',title),element('p','Տվյալները չբեռնվեցին։ Փորձեք կրկին կամ նորից մուտք գործեք։'));
 }
}
async function pages(query){
 const rows=[];
 for(let i=0;;i+=500){
  const {data,error}=await query().range(i,i+499);
  if(error)throw error;
  rows.push(...data);
  if(data.length<500)return rows;
 }
}
function stamp(when){return new Date(when).toLocaleString('hy-AM',{timeZone:'Asia/Yerevan'})}
function inbox(){
 return display('Նամակներ',async()=>{
  const rows=await pages(()=>client.from('ava_chats').select('id,visitor_name,created_at').order('created_at',{ascending:false}).order('id'));
  const view=element('div','');
  view.append(element('p',rows.length?'Զրույցը բացելիս նամակները կարդացված չեն նշվում։':'Զրույցներ չկան։'));
  for(const row of rows){
   const name=row.visitor_name||'Այցելու';
   view.append(control(name+' · '+stamp(row.created_at),()=>display(name,async()=>{
    const messages=await pages(()=>client.from('ava_messages').select('id,sender,message,created_at').eq('chat_id',row.id).order('created_at').order('id'));
    const thread=element('div','');
    thread.append(control('← Բոլոր զրույցները',inbox));
    if(!messages.length)thread.append(element('p','Նամակներ չկան։'));
    for(const m of messages)thread.append(element('small',(m.sender==='admin'?'AVA Realty':'Այցելու')+' · '+stamp(m.created_at)),element('p',m.message,'bubble'));
    return thread;
   }),'thread'));
  }
  return view;
 });
}
function summarize(rows,events){
 const map=new Map(rows.map(p=>[p.id,{label:p.property_code||p.address||'—',views:0,visitors:new Set(),favorites:new Set(),calls:0}]));
 for(const e of events){
  const item=map.get(e.property_id);if(!item)continue;
  if(e.event_type==='view'){item.views++;if(e.visitor_id)item.visitors.add(e.visitor_id)}
  if(e.event_type==='favorite'&&e.visitor_id)item.favorites.add(e.visitor_id);
  if(e.event_type==='call')item.calls++;
 }
 return [...map.values()].sort((a,b)=>b.views-a.views);
}
function statistics(days){
 return display('Հայտարարությունների վիճակագրություն',async()=>{
  const until=Date.now(),since=new Date(until-days*86400000).toISOString(),end=new Date(until).toISOString();
  const events=await pages(()=>client.from('ava_listing_events').select('property_id,visitor_id,event_type').gte('created_at',since).lt('created_at',end).order('id'));
  const rows=summarize(catalogRows,events),view=element('div','');
  for(const n of [1,7,30])view.append(control(n===1?'24 ժամ':n+' օր',()=>statistics(n),days===n?'':'secondary'));
  view.append(element('p','Գործող հայտարարություններ · Դիտում չունեն՝ '+rows.filter(r=>!r.views).length+' / '+rows.length));
  const scroll=element('div','','scroll'),table=element('table',''),head=element('tr','');
  for(const label of ['Կոդ','Դիտումներ','Եզակի այցելուներ','Նախընտրել են','Զանգի սեղմումներ'])head.append(element('th',label));
  table.append(head);
  for(const r of rows){
   const tr=element('tr','');
   for(const value of [r.label,r.views,r.visitors.size,r.favorites.size,r.calls])tr.append(element('td',value));
   table.append(tr);
  }
  scroll.append(table);view.append(scroll);return view;
 });
}
$('openMail').onclick=inbox;
$('openStats').onclick=()=>statistics(7);
$('openFB').onclick=()=>display('Facebook',async()=>{
 const {data:{session}}=await client.auth.getSession();
 if(!session)throw Error();
 const result=await fetch('/api/facebook',{method:'GET',redirect:'error',cache:'no-store',headers:{Authorization:'Bearer '+session.access_token}});
 if(result.status===503)return element('p','Cloudflare-ում էջի բանալին դեռ չկա։');
 const data=await result.json();
 if(data.error==='Unexpected Facebook Page')return element('p','Բանալին այլ էջի է պատկանում։ Ընտրեք AVA Realty-ն։');
 if(result.status===401||result.status===403)return element('p','Նորից մուտք գործեք ադմինի հաշվով։');
 if(!result.ok||!data.connected||!data.page?.name||!Array.isArray(data.posts))return element('p','Ստուգեք էջի բանալին և Facebook-ի գրառումները կարդալու իրավունքը։');
 const view=element('div','');
 view.append(element('strong','Միացված է՝ '+data.page.name));
 for(const post of data.posts)view.append(element('small',stamp(post.created_time)),element('p',post.message||'Առանց տեքստի հրապարակում','bubble'));
 return view;
});
$('openGoogle').onclick=()=>display('Google Analytics',async()=>{
 const {data:{session}}=await client.auth.getSession();
 if(!session)throw Error();
 const result=await fetch('/api/analytics',{cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+session.access_token}});
 if(result.status===503)return element('p','Google Analytics-ի կապը Cloudflare-ում դեռ կարգավորված չէ։');
 if([401,403].includes(result.status))return element('p','Ադմինի մուտքը չհաստատվեց։ Նորից մուտք գործեք։');
 if(result.status===502)return element('p','Google Analytics-ից պատասխան չստացվեց։ Ստուգեք JSON բանալին և հաշվետվությունների հասանելիությունը։');
 if(!result.ok)throw Error();
 const a=await result.json(),view=element('div','');
 if(!Number.isFinite(a.todayViews)||!Number.isFinite(a.live))throw Error();
 view.append(element('strong','Google Analytics-ը միացված է'));
 for(const [name,count] of [['Այժմ ակտիվ են',a.live],['Այսօրվա դիտումներ',a.todayViews],['Այսօրվա ակտիվ օգտատերեր',a.todayUsers],['Վերջին 7 օրվա դիտումներ',a.weekViews],['Վերջին 30 օրվա դիտումներ',a.monthViews]]){
   view.append(element('p',name+'՝ '+Number(count).toLocaleString()));
 }
 view.append(element('h3','Ակտիվ օգտատերերն ըստ երկրների · 7 օր'));
 for(const country of a.countries||[])view.append(element('p',country.name+' · '+country.count));
 return view;
});

function filter(){
 avaAdminSearch();
 $('count').textContent='Գտնվել է՝ '+Array.from($('items').children).filter(e=>e.style.display!=='none').length;
}
$('adminCodeSearch').oninput=filter;
$('logout').onclick=async()=>{
 closeReport();catalogRows=[];$('items').replaceChildren();$('editor').hidden=true;
 try{await client.auth.signOut({scope:'local'})}finally{location.reload()}
};
$('password').onkeydown=e=>{if(e.key==='Enter')$('login').click()};
$('login').onclick=async()=>{
 $('login').disabled=true;
 $('status').textContent='Ստուգում ենք մուտքը…';
 try{
 const {data:auth,error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
 if(error||auth.user?.id!==privateAdmin){
   if(!error)await client.auth.signOut({scope:'local'});
   $('status').textContent='Մուտքը չհաջողվեց։ Ստուգեք ադմինի տվյալները։';return;
 }
 const {data,error:err}=await client.from('properties')
 .select('id,property_code,address,title,price,rooms,description,type,images,building_type')
 .is('deleted_at',null).order('created_at',{ascending:false});
 if(err)throw err;
 catalogRows=data;
 $('items').replaceChildren();
 data.forEach(p=>{
 const el=document.createElement('div');el.className='item';
 ${part('el.dataset.search=', 'const actions=document.createElement')}
 const link=document.createElement('a');link.href='/property?id='+encodeURIComponent(p.id);
 link.target='_blank';link.rel='noopener';link.append(left);el.append(link);$('items').append(el);
 });
 $('status').textContent='';$('auth').hidden=true;$('editor').hidden=false;
 $('allAdminListings').open=true;filter();
 }catch{ $('status').textContent='Չհաջողվեց բեռնել ցանկը։ Խնդրում ենք նորից փորձել։' }
 finally{$('password').value='';$('login').disabled=false}
};
</script></body></html>`;
fs.writeFileSync(out+'/admin.html',readOnly);
fs.appendFileSync(out+'/_headers','/admin\n  Cache-Control: no-store\n/admin.html\n  Cache-Control: no-store\n');

// Keep the original editor and its photo pipeline, without the production data client.
const isolated = `function trialClient(rows,user){
  const photos=new Map();
  const bucket={
    async upload(key,blob){photos.set(key,URL.createObjectURL(blob));return {error:null}},
    getPublicUrl(key){return {data:{publicUrl:photos.get(key)}}}
  };
  return {
    auth:{getSession:async()=>({data:{session:{user}}})},
    storage:{from:()=>bucket},
    from(table){
      if(table==='property_private_notes')return {
        select(){return this},eq(){return this},async maybeSingle(){return {data:null}},
        async upsert(){return {error:null}}
      };
      if(table!=='properties')throw Error('Unsupported preview operation');
      let id,action='read',patch;
      function run(){
        let row=rows.find(p=>p.id===id);
        if(action==='insert'){
          row={...patch,id:crypto.randomUUID(),created_at:new Date().toISOString()};
          rows.unshift(row);
        }else if(action==='update'&&row)Object.assign(row,patch);
        else if(action!=='read')throw Error('Unknown listing');
        return {data:structuredClone(id||action==='insert'?[row]:rows),error:null};
      }
      return {
        select(){return this},order(){return this},
        eq(key,value){if(key!=='id')throw Error('Only listing IDs supported');id=value;return this},
        insert(value){action='insert';patch=value;return this},
        update(value){action='update';patch=value;return this},
        async single(){return {data:run().data[0],error:null}},
        then(resolve,reject){return Promise.resolve().then(run).then(resolve,reject)}
      }
    }
  }
}
function connect(){
  $('setup').classList.add('hidden');
  $('auth').classList.remove('hidden');
  const source=window.supabase.createClient(AVA_SUPABASE_URL,AVA_SUPABASE_KEY,{auth:{
    persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'ava-editor-trial'
  }});
  $('password').onkeydown=e=>{if(e.key==='Enter')$('login').click()};
  $('logout').onclick=()=>location.reload();
  $('login').onclick=async()=>{
    $('login').disabled=true;
    try{
      const {data,error}=await source.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
      if(error||data.user.id!==privateAdmin)throw Error();
      const result=await source.from('properties').select('*').is('deleted_at',null).order('created_at',{ascending:false});
      if(result.error)throw Error();
      client=trialClient(result.data,{id:data.user.id});
      await loadListings();
      $('auth').classList.add('hidden');
      $('editor').classList.remove('hidden');
      $('allAdminListings').open=true;
      message('Բեռնվել են հայտարարությունների փորձնական պատճենները։');
    }catch{$('loginStatus').textContent='Չհաջողվեց մուտք գործել կամ բեռնել ցանկը։'}
    finally{
      $('password').value='';
      await source.auth.signOut({scope:'local'}).catch(()=>{});
      $('login').disabled=false;
    }
  }
}
`;
let trial = admin.slice(0,admin.indexOf('<section id="avaInbox"')) +
  admin.slice(admin.indexOf('<style>#avaCategoryPicker'),admin.indexOf('<script>',admin.indexOf('start()})();</script><style>#avaCategoryPicker'))) +
  admin.slice(admin.lastIndexOf('<script>'));
trial=trial.replace(part('<script>(()=>{const input=document.getElementById("street','<script>function avaHouseFields()'),'')
 .replace(part('async function connect()', 'async function loadListings()'),()=>isolated)
 .replace(part('if(!error&&await privateAccess()){for(const p of data','if(error){message(\'Չհաջողվեց բեռնել'), '')
 .replace(part('<section class="panel" hidden style="display:none">','</main>'),'')
 .replace(part("$('copySql').onclick=", '(function init()'),'')
 .replace(part('<label style="display:flex;align-items:center;gap:8px;margin:12px 0"><input id="rememberLogin"','<button id="login"'),'<p id="loginStatus" role="status"></p>')
 .replace('actions.append(view,edit,bump,del)','actions.append(edit,del)')
 .replace('for(const permanent of [false,true])','for(const permanent of [false])')
 .replaceAll('Հրապարակել հայտարարությունը','Ավելացնել փորձնական պատճենը')
 .replaceAll('Պահպանել փոփոխությունները','Պահել փորձնական փոփոխությունները')
 .replaceAll('Հայտարարությունը հրապարակվեց։','Պատճենն ավելացվեց միայն այս էջում։')
 .replaceAll('Հայտարարությունը թարմացվեց։','Պատճենը թարմացվեց միայն այս էջում։')
 .replace('<head>','<head><meta name="robots" content="noindex,nofollow">')
 .replace('</head>','<style>#setup,#editor nav,#privateNotes,#auth #logout{display:none!important}#trialBanner{position:sticky;top:0;background:#fff1c6;color:#302810;z-index:500;padding:12px;text-align:center;font-weight:bold}</style></head>')
 .replace('<body>','<body><aside id="trialBanner">Փորձնական պատճեններ · Էջը թարմացնելիս բոլոր փոփոխությունները կվերանան։ <button onclick="location.reload()">Մաքրել և դուրս գալ</button></aside>');
if(trial.includes('komoot.io')||!trial.includes('function trialClient')||trial.includes('await moveLegacyCommission(p)')||
   trial.includes('id="sql"')||trial.includes('id="avaInbox"')||!trial.includes('id="avaCategoryPicker"')||
   trial.includes('client=window.supabase')||trial.includes('for(const permanent of [false,true]'))throw Error('Review editor isolation');
fs.writeFileSync(out+'/admin-test.html',trial);
fs.appendFileSync(out+'/_headers','/admin-test\n  Cache-Control: no-store\n/admin-test.html\n  Cache-Control: no-store\n');

// Generate the PNG from the same SVG as the original build.
require('sharp')('ava-social.svg').png().toFile(out+'/ava-social.png')
  .catch(error=>{console.error(error);process.exitCode=1});
// The Pages build runs before Functions are bundled. Never put the live HTML
// into the public static directory or expose a second path on the preview.
const livePages = {};
  for(const file of ['index.html','property.html','admin.html','listing-review.html','facebook-admin.html']){
    let html=fs.readFileSync(file,'utf8')
      .replaceAll('/.netlify/functions/analytics','/api/analytics')
      .replaceAll('/.netlify/functions/facebook','/api/facebook')
      .replaceAll('/.netlify/functions/social-image','/ava-social.png');
    if(file==='admin.html'){
      // Never run database cleanup on login. Retain the existing owner-only notes editor.
      html=html.replace(part('if(!error&&await privateAccess()){for(const p of data','if(error){message(\'Չհաջողվեց բեռնել'), '')
        .replace(part('<section class="panel" hidden style="display:none">','</main>'),'')
        .replace(part("$('copySql').onclick=", '(function init()'),'');
      if(html.includes('id="sql"')||html.includes('await moveLegacyCommission(p)'))throw Error('Review live editor');
    }
    const route=file==='index.html'?'/':'/'+file.slice(0,-5);
    livePages[route]=html;
  }
livePages['/robots.txt']='User-agent: *\nDisallow: /admin\nDisallow: /listing-review\nDisallow: /facebook-admin\nDisallow: /api/\nSitemap: https://avarealty.am/sitemap.xml\n';
fs.writeFileSync('cloudflare/live-pages.js','export default '+JSON.stringify(livePages)+';\n');
fs.writeFileSync(out+'/robots.txt','User-agent: *\nDisallow: /\n');
