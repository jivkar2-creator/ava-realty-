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
