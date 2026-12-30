// «Мои финансы»: работа без интернета. Сначала сеть, чтобы приходили обновления, без сети или при медленной связи из памяти.
// Данные владельца здесь не хранятся. Чужие кэши этого адреса не трогаем.
const PRE='moi-finansy-',C=PRE+'3';
const FILES=['./','index.html','store.js','core.js','icons.js','app.js','manifest.json','lib/pdf.min.js','lib/pdf.worker.min.js','media/icon-180.png','media/icon-192.png','media/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(PRE)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const saved=r=>caches.open(C).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?c.match('index.html'):undefined)));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 // большие неизменные файлы сразу из памяти
 if(/\/(lib|media)\//.test(u.pathname)){e.respondWith(saved(r).then(m=>m||fetch(r)));return}
 const net=fetch(u.href,{cache:'no-cache',credentials:'same-origin'}).then(async x=>{if(!x.ok)throw new Error(x.status);const c=await caches.open(C);await c.put(u.origin+u.pathname,x.clone());return x});e.waitUntil(net.catch(()=>{}));
 e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),4000))]).catch(()=>saved(r).then(m=>m||net)))});
