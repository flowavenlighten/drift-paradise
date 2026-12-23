const pw=require('playwright');(async()=>{for(const [n,tl] of [['chromium',false]]){const b=await pw[n].launch();const c=await b.newContext({userAgent:n==='chromium'?'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36':undefined,serviceWorkers:'block',locale:'pl-PL',viewport:{width:1300,height:900}});const p=await c.newPage();
 if(!tl)await c.route(/tally\.so/,r=>r.abort());
 p.on('requestfailed',r=>{if(/goatcounter|zgo/.test(r.url()))console.log(n,'PADLO',r.url().slice(0,90),r.failure().errorText)});p.on('response',r=>{if(/goatcounter|zgo/.test(r.url()))console.log(n,'ODP',r.status(),r.url().slice(0,90))});
 await c.route('https://flowavenlighten.github.io/drift-paradise/',r=>r.fulfill({path:'index.html',contentType:'text/html'}));
 await p.goto('https://flowavenlighten.github.io/drift-paradise/');await p.waitForTimeout(4000);
 await p.click('#tffoot');
 if(tl){await p.waitForTimeout(5000);await p.click('button.tf-altb')}else{await p.waitForSelector('.tf-alt textarea',{state:'visible',timeout:20000});console.log('zapas sam sie pokazal')}
 await p.selectOption('.tf-alt select','inne');await p.fill('.tf-alt textarea','TEST automatyczny '+n+(tl?'':' bez Tally')+' zażółć');await p.fill('.tf-alt input','claude');
 await p.evaluate(()=>{const o=Math.random;let k=0;Math.random=()=>k++?o():parseInt('test',36)/36**4+1e-9});
 await p.click('.tf-alt button.btn');await p.waitForTimeout(6000);console.log(n,'WYNIK',await p.evaluate(()=>[!!document.querySelector('.tf-okm'),(document.querySelector('.tf-okm,.tf-st')||{}).textContent]));await b.close()}})()
