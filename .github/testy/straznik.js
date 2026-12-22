// Codzienny strażnik: czy działająca strona, jej pliki i linki żyją.
const fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'../..');
const S=process.env.ADRES||'https://flowavenlighten.github.io/drift-paradise/';
const bad=[],warn=[],spij=ms=>new Promise(r=>setTimeout(r,ms));
async function get(u,m='GET'){let x;for(let i=0;i<3;i++){try{const r=await fetch(u,{method:m,redirect:'follow',signal:AbortSignal.timeout(25000),headers:{'user-agent':'Mozilla/5.0 (straznik drift-paradise)'}});x={s:r.status,t:m==='GET'?await r.text():''};if(r.status<500&&r.status!==429)return x}catch(e){x={s:0,t:'',e:String(e.cause&&e.cause.code||e.message)}}await spij(process.env.SZYBKO?200:15000)}return x}
(async()=>{
 const h=await get(S+'?straz='+Date.now()),sw=await get(S+'sw.js?straz='+Date.now());
 if(h.s!==200)bad.push(`strona nie odpowiada (${h.s} ${h.e||''})`);
 else{const v1=(h.t.match(/const DPVER='([0-9a-f]+)'/)||[])[1],v2=(sw.t.match(/CACHE='dp-([0-9a-f]+)'/)||[])[1];
  if(!v1)bad.push('strona wczytuje się niekompletna');else if(v1!==v2)warn.push(`różne wersje strony (${v1}) i sw.js (${v2}) – możliwe, że trwa publikacja`)}
 const pliki=['manifest.webmanifest','sitemap.xml','icon-192.png','icon-512.png','apple-touch-icon.png'];
 (function idz(d){for(const f of fs.readdirSync(path.join(ROOT,d),{withFileTypes:true})){const n=d+'/'+f.name;f.isDirectory()?idz(n):pliki.push(n)}})('assets');
 for(let i=0;i<pliki.length;i+=8)await Promise.all(pliki.slice(i,i+8).map(async f=>{const r=await get(S+f.split('/').map(encodeURIComponent).join('/'),'HEAD');if(r.s!==200)bad.push(`plik nie wczytuje się: ${f} (${r.s})`)}));
 // linki na zewnątrz: błąd tylko przy pewnym „nie istnieje”; blokady botów i chwilowe awarie to uwagi
 const l=[...new Set((h.t.match(/https:\/\/(?:discord\.gg|vk\.ru)\/[\w@./-]+/g)||[]).map(x=>x.replace(/[.\/]+$/,'')))];
 l.push('https://tally.so/r/kbZGlo','https://tally.so/widgets/embed.js','https://gc.zgo.at/count.js');
 for(const u of l){const d=u.match(/discord\.gg\/(\w+)/);const r=await get(d?'https://discord.com/api/v10/invites/'+d[1]:u);
  if(r.s===404||r.s===410)bad.push(`link nie działa: ${u}`+(d?' (zaproszenie wygasło)':''));else if(r.s!==200)warn.push(`nie udało się sprawdzić: ${u} (${r.s||r.e})`)}
 console.log(`plików: ${pliki.length}, linków: ${l.length}`);warn.forEach(x=>console.log('::warning::'+x));bad.forEach(x=>console.log('::error::'+x));
 console.log(bad.length?`PROBLEMY: ${bad.length}`:'STRONA DZIAŁA');process.exit(bad.length?1:0)})();
