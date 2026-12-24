// After node build-preview.cjs. All external calls are replaced with fixture data.
import {onRequest} from './functions/_middleware.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const id='11111111-1111-4111-8111-111111111111';
global.fetch=async()=>Response.json([{id,type:'sale',address:'Երևան, Կենտրոն',images:['https://example.org/photo.jpg'],property_code:'TEST',rooms:2,appliances:[]}]);
async function get(host,path,method='GET'){
  return onRequest({request:new Request('https://'+host+path,{method}),env:{},next:async()=>{
    const name=path.split('?')[0].replace(/\.html$/,'').slice(1)||'index';
    const file='cf-preview/'+name+'.html';
    return fs.existsSync(file)?new Response(fs.readFileSync(file),{headers:{'content-type':'text/html'}}):new Response(null,{status:404});
  }});
}
const live='avarealty.am',preview='ava-realty.pages.dev';
for(const host of [live,preview]){
  for(const [path,needle] of [['/','og:title'],['/property.html?id='+id,'https://example.org/photo.jpg'],['/homes/hy/kentron','TEST'],['/sitemap.xml',id],['/homes/ru','TEST'],['/homes/en','TEST']]){
    const r=await get(host,path);
    assert.equal(r.status,200);assert((await r.text()).includes(needle));
    assert.equal(r.headers.has('X-Robots-Tag'),host===preview);
  }
  for(const path of ['/admin','/admin.html']){
    const r=await get(host,path);
    assert.equal(r.status,200);assert.match(r.headers.get('Cache-Control'),/no-store/);
    assert.equal((await r.text()).includes('id="listingForm"'),host===live);
  }
  assert.equal((await get(host,'/api/analytics')).status,401);
  assert.equal((await get(host,'/admin-test')).status,host===live?404:200);
  assert.equal((await (await get(host,'/')).text()).includes('googletagmanager.com/gtag/js'),host===live);
}
assert.equal((await get(preview,'/api/facebook','POST')).status,405);
assert.equal((await get('www.avarealty.am','/property?id='+id)).headers.get('location'),'https://avarealty.am/property?id='+id);
assert.match(await (await get(live,'/robots.txt')).text(),/Sitemap:/);
console.log('Cloudflare hostname tests passed');
