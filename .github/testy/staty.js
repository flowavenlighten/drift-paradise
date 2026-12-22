// Pobiera zbiorcze statystyki z GoatCounter i drukuje je zaszyfrowane (logi repozytorium są publiczne).
const c=require('crypto'),fs=require('fs'),path=require('path');
const T=process.env.GOATCOUNTER_KLUCZ,B='https://driftparadise.goatcounter.com/api/v0/',dni=Math.min(365,Math.max(1,+process.env.DNI||30));
if(!T){console.log('::error::Brak sekretu GOATCOUNTER_KLUCZ w ustawieniach repozytorium');process.exit(1)}
const d=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10),q=`start=${d(dni)}&end=${d(-1)}`;
(async()=>{const o={od:d(dni),do:d(0)};let ok=0;
 for(const [k,u] of [['razem','stats/total?'+q],['strony','stats/hits?limit=100&daily=true&'+q],['zrodla','stats/toprefs?limit=50&'+q],['kraje','stats/locations?limit=50&'+q],['jezyki','stats/languages?limit=50&'+q],['ekrany','stats/sizes?'+q],['przegladarki','stats/browsers?limit=20&'+q],['systemy','stats/systems?limit=20&'+q]]){
  try{const r=await fetch(B+u,{headers:{authorization:'Bearer '+T.trim(),'content-type':'application/json'},signal:AbortSignal.timeout(30000)});if(r.ok){o[k]=await r.json();ok++}else{o[k]={blad:r.status};console.log(k+': kod '+r.status)}}catch(e){o[k]={blad:'polaczenie'};console.log(k+': brak połączenia')}
  await new Promise(r=>setTimeout(r,400))}
 // zgłoszenia z prostego formularza (zdarzenia „zgloszenie/<nr>/<i>-<ile>”; treść w tytule)
 const zg={};let po=0;for(let i=0;i<30;i++){let r,j;try{r=await fetch(B+'paths?limit=200&after='+po,{headers:{authorization:'Bearer '+T.trim(),'content-type':'application/json'},signal:AbortSignal.timeout(30000)});if(!r.ok){console.log('ścieżki: kod '+r.status);o.zgloszeniaBlad=r.status;break}j=await r.json()}catch(e){o.zgloszeniaBlad='polaczenie';break}
  for(const x of j.paths||[]){po=Math.max(po,x.id);const m=String(x.path).match(/zgloszenie\/(\w+)\/(\d+)-(\d+)$/);if(m)((zg[m[1]]=zg[m[1]]||{ile:+m[3],cz:{}}).cz[m[2]]=x.title)}
  if(!j.more||!(j.paths||[]).length)break;await new Promise(r=>setTimeout(r,400))}
 o.zgloszenia=Object.entries(zg).map(([nr,z])=>({nr,kiedy:new Date(parseInt(nr.slice(0,8),36)).toISOString(),ile:z.ile,jest:Object.keys(z.cz).length,tresc:Array.from({length:z.ile},(_,i)=>z.cz[i+1]||'[brak]').join('')}));
 if(process.env.ALARM){const n=o.zgloszenia.filter(z=>!z.nr.endsWith('test')&&Date.now()-new Date(z.kiedy)<864e5+18e5).length;if(o.zgloszeniaBlad){console.log('::error::Nie udało się sprawdzić zgłoszeń: '+o.zgloszeniaBlad);process.exit(1)}
  console.log(n?`::error::Nowe zgłoszenia z prostego formularza: ${n}. Napisz do Claude: sprawdź feedback`:'Brak nowych zgłoszeń');process.exit(n?1:0)}
 const key=c.randomBytes(32),iv=c.randomBytes(12),z=c.createCipheriv('aes-256-gcm',key,iv),e=Buffer.concat([z.update(require('zlib').gzipSync(JSON.stringify(o))),z.final()]);
 const rsa=c.publicEncrypt({key:fs.readFileSync(path.join(__dirname,'staty-pub.pem')),oaepHash:'sha256'},key);
 const out=Buffer.concat([rsa,iv,z.getAuthTag(),e]).toString('base64');for(let i=0;i<out.length;i+=4000)console.log('DANE '+out.slice(i,i+4000));
 console.log(`pobrano: ${ok}/8`);process.exit(ok?0:1)})();
