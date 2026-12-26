// Testy strony przed publikacją: każdy język, okna, szerokości, wyszukiwarka, pliki.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),http=require('http');
const ROOT=path.resolve(process.env.STRONA||path.join(__dirname,'../..'));
const L=['pl','en','ru','uk','es','pt','tr','fr','ar','ja','bg'],W=[320,390,768,1024,1440,2560];
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm','.webmanifest':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml'};
const bad=[],add=m=>{bad.push(m);console.log('BŁĄD: '+m)};
(async()=>{
 const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)){r.writeHead(403);return r.end()}if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});r.end(e?'':d)})});
 await new Promise(r=>srv.listen(0,r));const U='http://localhost:'+srv.address().port+'/';
 // 1. pliki i wersja
 const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),sw=fs.readFileSync(path.join(ROOT,'sw.js'),'utf8');
 const v1=(html.match(/const DPVER='([0-9a-f]+)'/)||[])[1],v2=(sw.match(/CACHE='dp-([0-9a-f]+)'/)||[])[1];
 if(!v1||v1!==v2)add(`wersja strony (${v1}) i sw.js (${v2}) się różnią`);
 for(const f of ['404.html','manifest.webmanifest','sitemap.xml','icon-192.png','icon-512.png','apple-touch-icon.png'])if(!fs.existsSync(path.join(ROOT,f)))add('brak pliku '+f);
 for(const f of new Set(html.match(/assets\/[\w./-]+\.\w{2,5}/g)||[]))if(!fs.existsSync(path.join(ROOT,f)))add('brak pliku '+f);
 // nazwy z odciskiem (np. 180sx-b-f7131c86.webp) bywają składane w skrypcie – szukamy ich po samej nazwie
 const mam=new Set();(function idz(d){for(const f of fs.readdirSync(d,{withFileTypes:true}))f.isDirectory()?idz(path.join(d,f.name)):mam.add(f.name)})(path.join(ROOT,'assets'));
 for(const f of new Set(html.match(/[\w-]+-[0-9a-f]{8}\.(?:webp|jpg|png)/g)||[]))if(!mam.has(f))add('brak zdjęcia '+f);
 const b=await chromium.launch();
 const open=async(l,w,h)=>{const c=await b.newContext({viewport:{width:w,height:h||900},serviceWorkers:'block'});const p=await c.newPage();
  await c.route(u=>u.hostname!=='localhost',r=>r.abort());
  p.on('pageerror',e=>add(`${l}@${w} skrypt: ${e.message}`));p.on('response',r=>{if(r.status()>=400)add(`${l}@${w} nie wczytuje się: ${r.url().replace(U,'')}`)});
  await p.addInitScript(l=>{try{localStorage.setItem('dp-lang',l);localStorage.setItem('dp-detail','full')}catch(e){}},l);await p.goto(U);await p.waitForTimeout(700);return p};
 // 2. okna i teksty w każdym języku
 for(const l of L){const p=await open(l,1280);
  const r=await p.evaluate(()=>{const c={};document.querySelectorAll('[id]').forEach(e=>c[e.id]=(c[e.id]||0)+1);return{cards:document.querySelectorAll('#content .card[id^="s"]').length,lang:document.documentElement.lang,dup:Object.keys(c).filter(k=>c[k]>1)}});
  if(r.cards<16)add(`${l}: tylko ${r.cards} kart`);if(!String(r.lang).startsWith(l))add(`${l}: język strony ${r.lang}`);if(r.dup.length)add(`${l}: zdublowane id ${r.dup}`);
  let txt=await p.evaluate(()=>document.body.innerText);
  for(const [x,d] of [['srvbtn','srvdlg'],['cheatbtn','cheatdlg'],['jrnlbtn','jrnldlg'],['rulesbtn','rulesdlg'],['compbtn','compdlg'],['mapbtn','mapdlg'],['helpbtn','helpdlg'],['qzbtn','qzdlg'],['im-an','andlg'],['im-gl','gldlg'],['im-cn','cndlg'],['tfbtn','tfdlg'],['fq-m','helpdlg'],['fq-d','helpdlg']]){
   const o=await p.evaluate(async([x,d])=>{const e=document.getElementById(x);if(!e)return null;e.click();await new Promise(r=>setTimeout(r,180));const g=document.getElementById(d);const o={open:!!g&&g.open,t:g?g.innerText:''};document.querySelectorAll('dialog[open]').forEach(z=>z.close());return o},[x,d]);
   if(!o||!o.open||o.t.trim().length<20)add(`${l}: okno ${d} się nie otwiera`);else txt+='\n'+o.t}
  const m=txt.match(/.{0,30}(undefined|\bNaN\b|\[object).{0,30}/g);if(m)add(`${l}: zły tekst „${m[0]}”`);
  await p.context().close()}
 console.log('okna i teksty: gotowe');
 // 2b. wejście z linku prosto do okna
 for(const [h,d] of [['analyzer','andlg'],['setup=2~1.02~13800~-0.09~28.5~-0.39~10100~0.41~55~-0.1~0.3','andlg'],['whats-new','cndlg'],['glossary','gldlg'],['feedback','tfdlg'],['rules','rulesdlg'],['help-faq','helpdlg'],['comp','compdlg'],['servers','srvdlg'],['cheat','cheatdlg'],['journal','jrnldlg'],['quiz','qzdlg'],['guess','gzdlg'],['challenges','chdlg'],['updates','sudlg']]){const c=await b.newContext({serviceWorkers:'block'});const p=await c.newPage();await c.route(u=>u.hostname!=='localhost',r=>r.abort());p.on('pageerror',e=>add(`link #${h.slice(0,12)} skrypt: ${e.message}`));await p.goto(U+'#'+h);await p.waitForTimeout(900);if(!await p.evaluate(d=>document.getElementById(d).open,d))add(`link #${h.slice(0,12)} nie otwiera ${d}`);await c.close()}
 console.log('linki do okien: gotowe');
 // 3. nic nie wystaje poza ekran
 for(const l of L)for(const w of W){const p=await open(l,w,800);const o=await p.evaluate(()=>{document.querySelectorAll('.card').forEach(c=>c.classList.add('in'));const s=document.documentElement.scrollWidth;return s>innerWidth+1?s:0});if(o)add(`${l}@${w}: strona szersza niż ekran (${o})`);await p.context().close()}
 console.log('szerokości: gotowe');
 // 4. wyszukiwarka
 const I=require('./hasla.json');let ok=0,zle=[];
 for(const [li,l] of L.entries()){const p=await open(l,1280);for(const [key,ph] of I){const q=ph[li];const r=await p.evaluate(q=>{const el=document.getElementById('q');el.focus();el.value=q;el.dispatchEvent(new Event('input'));return [...document.querySelectorAll('#recent .rec-i.go')].map(x=>x.dataset.k)},q);const a=String(r[0]);
   if(a===key||(key==='comp-6'&&a.startsWith('cpt:'))||a.startsWith('hp4:'+key+':')||(key==='help-currency'&&a.startsWith('hp4:')))ok++;else zle.push(`${l} „${q}” → ${a} zamiast ${key}`)}await p.context().close()}
 console.log(`wyszukiwarka: ${ok} dobrze, ${zle.length} źle`);zle.slice(0,15).forEach(add);
 await b.close();srv.close();
 console.log(bad.length?`\nNIE PRZESZŁO: ${bad.length}`:'\nWSZYSTKO OK');process.exit(bad.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
