// Cloudflare preview only. Never publish the repository root.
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
// Exclude editor, data migrations, trash, private notes, inbox and analytics.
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
<style>[hidden]{display:none!important}.item-main img{width:90px;height:65px;object-fit:cover}#status{padding:8px}#items a{color:#173d32}#adminSearchTop{padding:12px}</style>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script></head>
${part('<body>','<section class="panel" id="setup">')}
<p class="panel">Փորձնական տարբերակ · Միայն դիտում և որոնում</p>
<p role="status" id="status"></p>
<section class="panel" ${part('id="auth">','<label style="display:flex;align-items:center;gap:8px;margin:12px 0"><input id="rememberLogin"')}
<button id="login">Մուտք գործել</button></section>
<section id="editor" class="panel" hidden><button id="logout">Դուրս գալ</button>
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
function filter(){
 avaAdminSearch();
 $('count').textContent='Գտնվել է՝ '+Array.from($('items').children).filter(e=>e.style.display!=='none').length;
}
$('adminCodeSearch').oninput=filter;
$('logout').onclick=async()=>{
 $('items').replaceChildren();$('editor').hidden=true;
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
