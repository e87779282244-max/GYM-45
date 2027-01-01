// Хранилище приложения «Мои финансы»: IndexedDB этого телефона. Ничего не отправляет в сеть.
// Имя базы своё, потому что адрес сайта общий с другими приложениями владельца.
const Store=(()=>{
'use strict';
const NAME='moi-finansy',P={},subs=[];let idb=null;
const LISTS=['accs','srcs','bills','debts','goals','log','ops'],copy=o=>JSON.parse(JSON.stringify(o));
const obj=v=>v&&typeof v=='object'&&!Array.isArray(v);
const mix=(a,b)=>{const o={...a};for(const k in b)o[k]=obj(b[k])&&obj(o[k])?mix(o[k],b[k]):b[k];return o};
const tx=fn=>new Promise((ok,no)=>{let t;try{t=idb.transaction('docs','readwrite');fn(t.objectStore('docs'))}catch(e){return no(e)}t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||new Error('abort'))});
const load=()=>new Promise((ok,no)=>{const s=idb.transaction('docs').objectStore('docs'),k=s.getAllKeys(),v=s.getAll();v.onsuccess=()=>{for(const x in P)delete P[x];k.result.forEach((x,i)=>P[x]=v.result[i]);ok()};v.onerror=()=>no(v.error)});
const connect=()=>new Promise((ok,no)=>{if(!window.indexedDB)return no(new Error('no idb'));const r=indexedDB.open(NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>{idb=r.result;idb.onversionchange=()=>idb.close();idb.onclose=()=>idb=null;ok()};r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blocked'))});
const fire=()=>subs.forEach(f=>f());
const bc=window.BroadcastChannel?new BroadcastChannel(NAME):null;if(bc)bc.onmessage=()=>reload();
const told=()=>{fire();bc&&bc.postMessage(1)};
async function reload(){try{if(!idb)await connect();await load();fire()}catch(e){}}
// iPhone закрывает базу, пока приложение свёрнуто: одна попытка открыть заново
async function safe(fn){try{if(!idb)await connect();return await tx(fn)}catch(e){if(e&&e.name=='QuotaExceededError')throw e;try{idb&&idb.close()}catch(_){}await connect();return await tx(fn)}}
return{
 async open(){await connect();await load();try{navigator.storage?.persist?.()?.catch?.(()=>{})}catch(e){}},
 all:()=>copy(P),reload,on:f=>subs.push(f),
 get:p=>P[p]&&copy(P[p]),list:n=>Object.keys(P).filter(k=>k.startsWith(n+'/')).map(k=>({id:k.slice(n.length+1),...copy(P[k])})),
 async set(p,d){d=copy(d);await safe(s=>s.put(d,p));P[p]=d;told()},
 async update(p,d){const n=mix(P[p]||{},copy(d));await safe(s=>s.put(n,p));P[p]=n;told()},
 async del(p){await safe(s=>s.delete(p));delete P[p];told()},
 // Всё сразу и целиком: либо новая копия записана полностью, либо осталось прежнее
 async replace(docs){docs=copy(docs);await safe(s=>{s.clear();for(const p in docs)s.put(docs[p],p)});for(const x in P)delete P[x];Object.assign(P,docs);told()},
 LISTS}
})();
// Копия данных: проверка и очистка файла перед загрузкой
const Backup=(()=>{
'use strict';
// Данные прежних версий: одно число «Деньги сейчас» становится счётом. Возвращает true, если что-то поменял.
function upgrade(D){const m=D.main;if(!m||m.bal==null)return false;if(!Object.keys(D).some(k=>k.startsWith('accs/'))){let c='',t='';for(const k in D)if(k.startsWith('ops/'))for(const x of D[k].cov||[])if(x.t>t){t=x.t;c=x.c}
  D['accs/main']={n:'Карта',b:m.bal,at:m.balAt||0,ic:'card',cl:0,o:1,...(c?{c}:{})}}const{bal,balAt,...rest}=m;D.main=rest;return true}
const n=v=>Number.isFinite(+v)?+v:0,s=(v,l)=>String(v??'').slice(0,l||80),day=v=>Math.min(31,Math.max(1,Math.round(n(v))||1)),D=/^\d{4}-\d\d-\d\d$/,M=/^\d{4}-\d\d$/,ID=/^[\w-]{1,40}$/;
const d=v=>D.test(v)?v:'',arr=v=>Array.isArray(v)?v:[],IC=v=>typeof v=='string'&&/^[a-z]{2,10}$/.test(v),keep=(o,ks)=>Object.fromEntries(ks.filter(k=>o[k]!=null).map(k=>[k,n(o[k])]));
function read(text){let j;try{j=JSON.parse(String(text).replace(/^\uFEFF/,''))}catch(e){return{err:'Это не файл копии. Нужен файл finansy с окончанием .json.'}}
 if(!j||j.app!='Мои финансы'||typeof j.main!='object'||!j.main||Array.isArray(j.main))return{err:'Это не копия приложения «Мои финансы».'};
 const m=j.main,out={main:{...keep(m,['bal','balAt','base','pct','self','cush','cushAt','copyAt','usd','usdAt','dep'])}};if(d(m.next))out.main.next=m.next;if(m.order=='rate'||m.order=='small')out.main.order=m.order;
 const secs=arr(m.secs).filter(x=>x&&ID.test(x.id)).map(x=>({id:x.id,n:s(x.n,40),g:['p','w','h'].includes(x.g)?x.g:'p',...(IC(x.ic)?{ic:x.ic}:{})}));if(secs.length)out.main.secs=secs;
 const sx={};for(const k in m.sx||{})if(ID.test(k)&&m.sx[k]){const v=m.sx[k],o={};if(v.n)o.n=s(v.n,40);if(IC(v.ic))o.ic=v.ic;if(v.h)o.h=1;sx[k]=o}if(Object.keys(sx).length)out.main.sx=sx;
 const ok=x=>x&&typeof x=='object'&&ID.test(x.id),se=v=>ID.test(v)?v:'';
 for(const a of arr(j.accs).filter(ok))out['accs/'+a.id]={n:s(a.n,40),b:a.b==null?null:n(a.b),at:n(a.at),ic:IC(a.ic)?a.ic:'card',cl:Math.abs(Math.round(n(a.cl)))%8,o:n(a.o),...(a.k=='cash'||a.k=='dep'?{k:a.k}:{}),...(a.k=='dep'?{cur:a.cur=='USD'?'USD':'KZT',g:se(a.g)}:{}),...(/^\d{4}$/.test(a.c)?{c:a.c}:{})};
 for(const a of arr(j.srcs).filter(ok))out['srcs/'+a.id]={n:s(a.n,40),p:n(a.p),ic:IC(a.ic)?a.ic:'coin',o:n(a.o)};
 for(const b of arr(j.bills).filter(ok))out['bills/'+b.id]={n:s(b.n,60),a:n(b.a),day:day(b.day),s:se(b.s)||'other',since:d(b.since),o:n(b.o)};
 for(const b of arr(j.debts).filter(ok))out['debts/'+b.id]={n:s(b.n,60),b:n(b.b),m:n(b.m),r:Math.min(999,Math.max(0,n(b.r))),day:day(b.day),od:!!b.od,at:n(b.at),since:d(b.since),o:n(b.o)};
 for(const g of arr(j.goals).filter(ok))out['goals/'+g.id]={n:s(g.n,60),a:n(g.a),s:n(g.s),by:M.test(g.by)?g.by:'',at:n(g.at),o:n(g.o)};
 for(const e of arr(j.log).filter(ok)){if(!['inc','spend','pay','save','zero','move'].includes(e.t)||!d(e.d))continue;const o={at:n(e.at),d:e.d,t:e.t,a:n(e.a)};if(e.s)o.s=se(e.s);for(const k of['acc','to','src'])if(e[k])o[k]=se(e[k]);if(e.c)o.c=true;if(e.ref)o.ref=se(e.ref);if(M.test(e.p))o.p=e.p;if(e.x)o.x=1;if(e.a2!=null)o.a2=n(e.a2);if(e.n)o.n=s(e.n,90);out['log/'+e.id]=o}
 let ops=0,last='';for(const k in j.ops||{}){if(!M.test(k))continue;const q=j.ops[k]||{},L=arr(q.ops).filter(o=>o&&d(o.d)&&/^[bxoilwfc]$/.test(o.t)).map(o=>{const r={d:o.d,a:n(o.a),t:o.t,l:s(o.l,60)};if(o.k)r.k=se(o.k);if(/^\d{4}$/.test(o.c))r.c=o.c;if(o.s)r.s=se(o.s);return r});ops+=L.length;out['ops/'+k]={ops:L,cov:arr(q.cov).filter(c=>c&&d(c.f)&&d(c.t)).map(c=>{if(c.t>last)last=c.t;return{c:/^\d{4}$/.test(c.c)?c.c:'',f:c.f,t:c.t}})}}
 const r={};for(const k in j.rules||{})if(ID.test(k)&&se(j.rules[k]))r[k]=j.rules[k];out.rules={r};
 upgrade(out);const cnt=p=>Object.keys(out).filter(k=>k.startsWith(p+'/')).length;
 return{docs:out,date:d(j.date),n:{ops,last,rules:Object.keys(r).length,bills:cnt('bills'),debts:cnt('debts'),goals:cnt('goals'),accs:cnt('accs'),srcs:cnt('srcs'),log:cnt('log')}}}
return{read,upgrade}})();
