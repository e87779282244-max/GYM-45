/* Пропуск тренировки: все программы. Проверяет, что пропуск двигает план ровно на одну тренировку, ничего не пишет в историю
   и не меняет веса, 1ПМ, ТМ, волны, рекорды и счёт перерыва. Браузер не нужен:
   npm i jsdom (в любой папке) && NODE_PATH=эта_папка/node_modules node tests/skip_check.js index.html   (V=1 — показать все строки) */
const {JSDOM,VirtualConsole}=require("jsdom"),fs=require("fs");
const boot=async(file,data)=>{const vc=new VirtualConsole(),errs=[];vc.on('jsdomError',e=>{if(!/Not implemented|Could not load/.test(e.message))errs.push(e.message+' '+((e.detail&&e.detail.stack)||'').slice(0,300));});vc.on('error',(...a)=>errs.push('console.error '+a.map(x=>x&&x.stack||x).join(' ').slice(0,400)));
 const d=new JSDOM(fs.readFileSync(file,'utf8'),{url:'http://localhost/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
  w.scrollTo=()=>{};Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){for(let e=this;e;e=e.parentElement)if(e.hidden||e.style.display==='none')return null;return this.isConnected?this.parentElement:null;}});w.URL.createObjectURL=()=>'blob:x';w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addListener(){},addEventListener(){}});w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=()=>{};w.HTMLMediaElement.prototype.load=()=>{};w.fetch=()=>Promise.reject(new Error('net'));
  if(!w.crypto.getRandomValues)w.crypto.getRandomValues=a=>a;w.HTMLCanvasElement.prototype.getContext=()=>null;
  if(data)Object.keys(data).forEach(k=>w.localStorage.setItem(k,data[k]));}});
 await new Promise(r=>setTimeout(r,900));const E=x=>d.window.eval(x);return {d,w:d.window,E,errs,dump:()=>{const o={},l=d.window.localStorage;for(let i=0;i<l.length;i++)o[l.key(i)]=l.getItem(l.key(i));return o;}};};
let P=0,F=0;const ok=(n,c,x)=>{c?P++:F++;if(!c||process.env.V)console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?' · '+JSON.stringify(x):''));};
(async()=>{const a=await boot(process.argv[2]);const {E,w}=a;
E("el('login').style.display='none';coolOffer=function(){};window.setTimeoutX=0");
// ---------- авторские
const ids=E("auAll().map(p=>p.id)");
for(const id of ids){
 const r=E(`(()=>{const p=auAll().find(x=>x.id==='${id}');localStorage.clear();if(p.rebuild)p.rebuild();
  const v=auSt();v.act={'${id}':{start:addDays(localDate(),-10),base:0}};auSave(v);
  // сделать 3 тренировки по плану с весами
  const H=[];for(let i=0;i<3;i++){const n=auPlanNext(p),d=p.weeks[n.w].days[n.d],log={};d.ex.forEach(e=>log[e[0]]=Array.from({length:Array.isArray(e[4])?e[4].length:e[1]},()=>({w:40,r:i===1?1:20,done:true})));
   const h=safe.get();h.push({date:addDays(localDate(),-9+i*3),st:'s'+i,name:d.name,vol:1,sec:p.sec||'body',log,au:{id:p.id,w:n.w}});safe.set(h);}
  const plans=()=>{const o=[];p.weeks.forEach((W,wi)=>W.days.forEach(d=>{const q={name:d.name,ex:d.ex,sec:p.sec||'body',au:{id:p.id,w:wi},planR:d.planR?1:0,fixed:p.sec==='pwr'?1:0,wPlan:p.rebuild?1:0};dayView={p:q,computed:!!p.computed};d.ex.forEach(e=>{const s=planOf(e,q);o.push([d.name,e[0],s.w,s.sets,s.reps,(!p.computed&&prSug(e,q,lastResult(e[0]))||{}).why])})}));return JSON.stringify(o);};
  const b=plans(),hist=localStorage.getItem(KEY),rm=localStorage.getItem(RMK),k0=auPos(p),n0=auPlanNext(p),date0=auPlanDate(p),gap0=brkGap({au:{id:p.id}});
  authOpen(p);const btn=el('bodyDays').querySelector('.skp-btn'),lbl=btn&&btn.textContent;if(!btn)return {nobtn:1};
  btn.click();const mid=auPos(p);btn.click();const k1=auPos(p),n1=auPlanNext(p),go=el('bodyDays').querySelector('.au-go').textContent;
  // шаг ожидаемой следующей
  const exp=(()=>{const tot=auTotal(p);return n1&&p.weeks[n1.w].days[n1.d].name;})();
  const res={lbl,mid:mid===k0,k:k1-k0,go:go===exp+' ›',changed:n0.d!==n1.d||n0.w!==n1.w||p.weeks[n0.w].days.length===1,same:plans()===b,hist:localStorage.getItem(KEY)===hist,rm:localStorage.getItem(RMK)===rm,gap:gap0===brkGap({au:{id:p.id}}),date:auPlanDate(p)>=localDate(),date0,date1:auPlanDate(p),real:auReal(p)};
  // дойти пропусками до конца
  const tot=auTotal(p);if(tot){let g=0;while(auPlanNext(p)&&g++<500)skpDo('au:'+p.id);authRender(p);res.end=auDone(p)&&/План пройден: сделано 3 из/.test(el('bodyDays').textContent)&&!el('bodyDays').querySelector('.skp-btn');
   el('bodyDays').querySelector('.au-fin').click();const ar=parGet().slice(-1)[0];res.arch=ar.done===3&&/Пропущено: /.test(ar.verdict);}
  return res;})()`);
 const good=r.lbl&&r.mid&&r.k===1&&r.go&&r.changed&&r.same&&r.hist&&r.rm&&r.gap&&r.date&&r.real===3&&r.end!==false&&r.arch!==false;ok('au:'+id,good,good?undefined:r);}
// ---------- 5/3/1
let r=E(`(()=>{localStorage.clear();const v=w5Store();const now=w5Now();v.cycles.push({id:'w5-x',createdAt:now,updatedAt:now,start:addDays(localDate(),-20),n:1,phase:'classic',days:4,variant:'v1',assist:'bbb',inc:'std',warm:true,step:2.5,tm:{press:50,dead:150,bench:90,squat:120},rm1:{},recs:[],closedAt:null,completedAt:null});v.activeId='w5-x';w5Save(v);
 const sug0=JSON.stringify(W5_ORDER.map(l=>w5Suggest(w5Active())[l].tm));
 show('w531');const b=el('w5Skip');const l=b.textContent;b.click();b.click();const c=w5Active();const o={l,next:w5Next(c),did:w5Did(c,0),n:c.recs.length,txt:el('w5Body').textContent.includes('Занятий 0 из 16 · пропущено 1'),row:el('w5Sess').textContent.includes('пропущено'),sug:JSON.stringify(W5_ORDER.map(l=>w5Suggest(c)[l].tm))===sug0,why:w5Suggest(c).press.why,gap:brkGap({w5:1}),hist:safe.get().length,tm:JSON.stringify(c.tm)};
 // все 16 занятий пропущены: цикл закончен, ТМ не меняется
 for(let i=0;i<15;i++)skpDo('w531');const c2=w5Active();renderW5();o.end=w5Next(c2)===-1&&!!c2.completedAt&&!el('w5Skip');o.tmSame=W5_ORDER.every(l=>w5Suggest(c2)[l].tm===c2.tm[l]);
 return o})()`);ok('5/3/1',r.next===1&&!r.did&&r.txt&&r.row&&r.sug&&r.hist===0&&r.gap===0&&r.end&&r.tmSame,r);
// 5/3/1: норма закрыта в сделанных, остальное пропущено → +шаг; срыв → −10 %
r=E(`(()=>{localStorage.clear();const v=w5Store(),now=w5Now();v.cycles.push({id:'w5-y',createdAt:now,updatedAt:now,start:localDate(),n:1,phase:'classic',days:4,variant:'v1',assist:'bbb',inc:'std',warm:true,step:2.5,tm:{press:50,dead:150,bench:90,squat:120},rm1:{},recs:[{uid:'a',s:0,wave:1,finishedAt:now,updatedAt:now,full:true,pr:[],lifts:{press:{w:42.5,r:8,need:5,amrap:'full',e1:54,ok:true}}},{uid:'b',s:1,wave:1,finishedAt:now,updatedAt:now,full:true,pr:[],lifts:{dead:{w:127.5,r:3,need:5,amrap:'full',e1:140,ok:false}}}],closedAt:null,completedAt:null});v.activeId='w5-y';w5Save(v);for(let i=0;i<14;i++)skpDo('w531');const s=w5Suggest(w5Active());return {p:s.press.tm,d:s.dead.tm,b:s.bench.tm,q:s.squat.tm}})()`);ok('5/3/1 ТМ после цикла',r.p===52.5&&r.d===135&&r.b===90&&r.q===120,r);
// ---------- ЛЗ / ТХ / ТА
r=E(`(()=>{localStorage.clear();const now=lzNow(),v=lzStore();v.progs.push({id:'lz-1',createdAt:now,updatedAt:now,start:localDate(),cfg:{pu:{rm:40},di:{rm:60},mu:'rings'},recs:[],closedAt:null});LZ_ORDER.forEach(k=>v.progs[0].cfg[k]={rm:50});v.activeId='lz-1';lzSave(v);
 const st=()=>lzState(lzActive()),L=()=>JSON.stringify(Object.values(st().lifts).map(x=>[x.W,x.L,x.R,x.incs.length]));const a=L(),seq=[st().next];show('lz');for(let i=0;i<7;i++){el('lzSkip').click();el('lzSkip').click();seq.push(st().next);}return {seq,same:a===L(),week:st().week,hist:safe.get().length,mp:mpList().find(x=>x.k==='lz').s,gap:brkLast({lz:1})}})()`);
ok('ЛЗ',r.same&&r.seq.join()==='mon,wed,fri,mon,wed,fri,mon,wed'&&r.hist===0&&r.gap===null,r);
r=E(`(()=>{localStorage.clear();const now=txNow(),v=txStore();v.progs.push({id:'tx-1',createdAt:now,updatedAt:now,start:localDate(),cfg:{t:{sq:120,bp:90,pr:60,dl:150,pc:0},days:3,mode:'std',pc:'pc'},recs:[],closedAt:null});v.activeId='tx-1';txSave(v);
 const st=()=>txState(txActive()),L=()=>JSON.stringify([st().t,st().miss]);const a=L(),seq=[st().next];show('tx');const l=el('txSkip').textContent;for(let i=0;i<7;i++){el('txSkip').click();el('txSkip').click();seq.push(st().next);}return {l,seq,same:a===L(),week:st().week,h:el('txBody').textContent.includes('История · 0 трен.')}})()`);
ok('ТХ',r.same&&r.seq.join()==='vd,ld,id,vd,ld,id,vd,ld'&&r.week===3&&r.h,r);
r=E(`(()=>{localStorage.clear();const now=cjNow(),v=cjStore();v.progs.push({id:'cj-1',createdAt:now,updatedAt:now,start:localDate(),cfg:{rm:{sq:180,bp:120,dl:200}},recs:[],closedAt:null});v.activeId='cj-1';cjSave(v);
 const st=()=>cjState(cjActive()),seq=[st().next];show('cj');for(let i=0;i<5;i++){el('cjSkip').click();el('cjSkip').click();seq.push(st().next);}return {seq,rm:cjActive().cfg.rm,pr:Object.keys(cjPRs()).length,week:st().week}})()`);
ok('ТА',r.seq.join()==='mel,meu,del,deu,mel,meu'&&r.rm.sq===180&&!r.pr&&r.week===2,r);
// ---------- GVT 2.0
r=E(`(()=>{localStorage.clear();const v=g2Store(),P=g2New({start:addDays(localDate(),-5)});P.st[0].setup=true;g2MainKeysOf(P,0).forEach(k=>P.st[0].ws[k]={w:60});v.progs.push(P);v.activeId=P.id;g2Save(v);show('gvt');const ws=JSON.stringify(g2Active().st[0].ws),nd=g2NextDate(g2Active());const d=[g2NextSlot(g2Active()).day];const l=el('gvtSkip').textContent;for(let i=0;i<4;i++){el('gvtSkip').click();el('gvtSkip').click();d.push(g2NextSlot(g2Active()).day);}
 const o={l,d,same:ws===JSON.stringify(g2Active().st[0].ws),pos:g2Active().st[0].pos,skp:g2Active().st[0].skp,recs:g2Active().recs.length,date:nd===g2NextDate(g2Active()),t:el('gvtBody').textContent.includes('Пропущено: 4'),win:0};
 // конец этапа
 let g=0;while(g2Active().stage===0&&g++<40)skpDo('gvt2');o.stage=g2Active().stage;o.st=g2Active().st[0].status;g2Render();o.noBtn=!el('gvtSkip');
 // этап с волнами
 const v2=g2Store(),Q=g2Active(v2),si=G2S.findIndex(s=>s.algo==='agvt');Q.st.forEach((s,i)=>{if(i<si)s.status='done'});Q.stage=si;Q.st[si].status='active';Q.st[si].setup=true;g2MainKeysOf(Q,si).forEach(k=>Q.st[si].ws[k]={ptr:1,plan:g2PlanAG(Q,si,k,60)});g2Save(v2);const W=JSON.stringify(g2Active().st[si].ws);o.wd=[g2NextSlot(g2Active()).day];for(let i=0;i<6;i++){skpDo('gvt2');o.wd.push(g2NextSlot(g2Active()).day);}o.wsame=W===JSON.stringify(g2Active().st[si].ws)&&g2Active().stage===si;
 // остался один день
 const v3=g2Store(),Z=g2Active(v3);G2S[si].d.forEach((D,i)=>{if(i)D.A.forEach(a=>Z.st[si].ws[g2Key(Z,si,a[0])].ptr=7)});g2Save(v3);const p0=g2Active().st[si].pos;o.one=skpDo('gvt2');o.p=g2Active().st[si].pos===p0;return o})()`);
ok('GVT 2.0',r.same&&r.d.join()==='0,1,2,0,1'&&r.pos===4&&r.skp===4&&r.recs===0&&r.date&&r.t&&r.stage===1&&r.wsame&&r.wd.join()==='0,1,2,3,4,5,0'&&!!r.one&&r.p,r);
// ---------- кроссфит
r=E(`(()=>{localStorage.clear();const lvl=CF_CATS[0].k;cfProgStart(lvl,3,1);CF_CUR_CAT=lvl;cfOpenCat(lvl);const L=cfProgList(cfProg()),n0=cfProgNext(cfProg()).name;el('cfSkip').click();el('cfSkip').click();const o={n0,n1:cfProgNext(cfProg()).name,uniq:cfProgUniq(cfProg()),res:cfGet().res.length,t:el('cfCatList').textContent.includes('пропущено: 1')};
 for(let i=1;i<L.length;i++)skpDo('cf');cfRenderCat();o.end=cfProgNext(cfProg())===null&&el('cfCatList').textContent.includes('Круг пройден: сделано 0 из')&&!el('cfSkip');cfProgAgain();o.again=cfProgNext(cfProg()).name===n0;o.v=parGet().slice(-1)[0].verdict;return o})()`);
ok('кроссфит',r.n0!==r.n1&&r.uniq===0&&r.res===0&&r.t&&r.end&&r.again&&!/полностью/.test(r.v),r);
// ---------- свои
r=E(`(()=>{localStorage.clear();const v=myStore();v.progs.push({id:'my-1',name:'Моя',sec:'body',pw:3,days:['A','B','C'].map(n=>({name:n,ex:[{n:'Жим лёжа',sets:3,lo:8,hi:12,rest:90}]}))});v.act='my-1';mySave(v);show('my');const g=()=>myNextDay(myList()[0]),d=[g()];const S=()=>{const b=el('myBody').querySelector('.skp-btn');b.click();b.click();d.push(g());};S();S();const h=safe.get();h.push({date:localDate(),name:'C',my:{id:'my-1',d:2},log:{}});safe.set(h);d.push(g());renderMy();S();S();return {d,cnt:myCount('my-1')}})()`);
ok('свои программы',r.d.join()==='0,1,2,0,1,2'&&r.cnt===1,r);
// ---------- дни
r=E(`(()=>{localStorage.clear();const s=skGet();s.start=addDays(localDate(),-7);s.done={};skSave(s);show('sotka');renderSotka();const t=skToday(skGet());const b=el('dSkip');b.click();b.click();const q=skGet();const o={t,sk:Object.keys(q.sk),done:Object.keys(q.done).length,view:skView,next:mpList().find(x=>x.k==='sotka').next,miss:el('skCal').children[t-1].className,sch:el('skSched').textContent.includes('Пропущено')};skView=t;renderSotka();o.note=el('skDay').textContent.includes('Тренировка пропущена')&&!!el('skGo');o.arch=skArchive();o.clean=!skGet().sk;return o})()`);
ok('Выживший',r.sk.join()===String(r.t)&&!r.done&&r.view===r.t+1&&r.next===null&&/miss/.test(r.miss)&&r.note&&r.clean,r);
for(const id of E("Object.keys(PP)")){r=E(`(()=>{localStorage.clear();const s=ppGet('${id}'),P=PP['${id}'];P.fields.forEach(f=>s.t[f[0]]=f[2]?+f[2][0][0]:8);s.start=localDate();ppSave('${id}',s);openPP('${id}');const b=el('dSkip');if(!b)return {type:P.plan(1,s).type};b.click();b.click();const q=ppGet('${id}');return {sk:Object.keys(q.sk).join(),done:Object.keys(q.done).length,view:ppView}})()`);ok('pp:'+id,(r.sk==='1'&&!r.done&&r.view>1)||r.type==='rest'||r.type==='test',r);}
r=E(`(()=>{const f=t=>arPlan(15,{t}).type&&arPlan(17,{t}).w.fmt;return [f({tr:2}),f({tr:2,tr2:3}),f({tr:2,tr2:3,tr3:4})]})()`);ok('Армстронг: пропуск не сбрасывает повторы',/по 2/.test(r[0])&&/по 3/.test(r[1])&&/по 4/.test(r[2]),r);
r=E(`(()=>{localStorage.clear();show('hc');renderHC();const t0=hcGet();el('hcSkip').click();el('hcSkip').click();const t=hcGet();return [t0.next,t.next,t.sessions,JSON.stringify(t.sl)===JSON.stringify(t0.sl),el('hcNext').textContent]})()`);ok('Здравствуй, пол!',r.join()==='A,B,0,true,B',r);
// ---------- обзор дня: Скорбь
r=E(`(()=>{localStorage.clear();const p=OW_PROG,v=auSt();v.act={opwave:{start:localDate(),base:0}};auSave(v);show('home');renderDashActive();el('tdGo').click();const o={t0:el('dayTitle').textContent,b:el('daySkipB').textContent};el('daySkipB').click();el('daySkipB').click();o.t1=el('dayTitle').textContent;o.scr=currentScreen;o.b2=el('daySkipB').textContent;
 // начали и отметили подход — кнопки нет, пропуск с экрана программы не проходит
 beginWorkout(dayView.p,false);current.sets[0][0].done=true;current.sets[0][0].warm=false;saveDraft();renderDay();o.hid=el('daySkip').hidden;const k=auPos(p);authOpen(p);const b=el('bodyDays').querySelector('.skp-btn');b.click();b.click();o.block=auPos(p)===k;
 // пустая тренировка закрывается
 current.sets.forEach(s=>s.forEach(x=>x.done=false));saveDraft();b.click();b.click();o.free=auPos(p)===k+1&&current===null&&!getDraft();
 // другой день — без кнопки
 const d=p.weeks[0].days[7];startWorkout({name:d.name,ex:d.ex,sec:'body',au:{id:'opwave',w:0}},false);o.other=el('daySkip').hidden;o.ow=(authOpen(p),el('owCard').textContent.replace(/\\s+/g,' ').slice(0,200));o.wg=wgData().next.t;return o})()`);
ok('обзор дня',r.t0!==r.t1&&r.scr==='day'&&r.hid&&r.block&&r.free&&r.other&&/всего тренировок: 0 · пропущено: 2/.test(r.ow),r);
// реальное завершение после пропуска
r=E(`(()=>{localStorage.clear();const p=OW_PROG,v=auSt();v.act={opwave:{start:localDate(),base:0}};auSave(v);skpDo('au:opwave');auPlanStart(p,auPlanNext(p));beginWorkout(dayView.p,false);current.sets.forEach(s=>s.forEach(x=>{x.done=true;x.w=x.w||20;}));finishWorkout();return {pos:auPos(p),h:safe.get().length,n:safe.get()[0].name,next:OW_DAYS[auPlanNext(p).d].name}})()`);ok('тренировка после пропуска',r.pos===2&&r.h===1,r);
// перерыв: пропуск не сбрасывает
r=E(`(()=>{localStorage.clear();const now=lzNow(),old=new Date(Date.now()-20*864e5).toISOString(),v=lzStore();const cfg={mu:'rings'};LZ_ORDER.forEach(k=>cfg[k]={rm:50});v.progs.push({id:'lz-1',createdAt:old,updatedAt:now,start:addDays(localDate(),-25),cfg,recs:[{uid:'q',kind:'mon',week:1,finishedAt:old,updatedAt:old,mu:9,lifts:{}}],closedAt:null});v.activeId='lz-1';lzSave(v);const g=brkGap({lz:1});skpDo('lz');return [g,brkGap({lz:1})]})()`);ok('перерыв 20 дней после пропуска',r[0]===r[1]&&r[0]>=19,r);
// лёгкая неделя
r=E(`(()=>{localStorage.clear();const v=lwStore();v.act={id:'lw-1',from:'cbum',start:localDate(),n:lwDays(lwFrom('cbum')).n,done:0,last:''};lwSave(v);lwGo();const t=el('dayTitle').textContent;el('daySkipB').click();el('daySkipB').click();const o=[t,el('dayTitle').textContent,lwStore().act.done];while(lwStore().act)skpDo('lw');return o.concat(lwStore().hist.length)})()`);ok('лёгкая неделя',r[0]!==r[1]&&r[2]===1&&r[3]===1,r);
// из обзора дня в остальных
for(const k of ['w531','lz','tx','cj','gvt2']){r=E(`(()=>{localStorage.clear();const now=w5Now();
 if('${k}'==='w531'){const v=w5Store();v.cycles.push({id:'w5-x',createdAt:now,updatedAt:now,start:localDate(),n:1,phase:'classic',days:4,variant:'v1',assist:'bbb',inc:'std',warm:true,step:2.5,tm:{press:50,dead:150,bench:90,squat:120},rm1:{},recs:[]});v.activeId='w5-x';w5Save(v);}
 if('${k}'==='lz'){const v=lzStore(),cfg={mu:'rings'};LZ_ORDER.forEach(q=>cfg[q]={rm:50});v.progs.push({id:'lz-1',createdAt:now,updatedAt:now,start:localDate(),cfg,recs:[]});v.activeId='lz-1';lzSave(v);}
 if('${k}'==='tx'){const v=txStore();v.progs.push({id:'tx-1',createdAt:now,updatedAt:now,start:localDate(),cfg:{t:{sq:120,bp:90,pr:60,dl:150,pc:0},days:4,mode:'std',pc:'pc'},recs:[]});v.activeId='tx-1';txSave(v);}
 if('${k}'==='cj'){const v=cjStore();v.progs.push({id:'cj-1',createdAt:now,updatedAt:now,start:localDate(),cfg:{rm:{sq:180,bp:120,dl:200}},recs:[]});v.activeId='cj-1';cjSave(v);}
 if('${k}'==='gvt2'){const v=g2Store(),P=g2New({});P.st[0].setup=true;g2MainKeysOf(P,0).forEach(q=>P.st[0].ws[q]={w:60});v.progs.push(P);v.activeId=P.id;g2Save(v);show('gvt');el('g2Open').click();}else dashGo(mpList().find(x=>x.k==='${k}'));
 const t=el('dayTitle').textContent,b=el('daySkipB');if(!b)return {no:t};b.click();b.click();return {t,t1:el('dayTitle').textContent,s:currentScreen,x:skpNext('${k}').n}})()`);ok('обзор '+k,!r.no&&(k==='gvt2'?r.s==='gvt':r.s==='day'&&r.t!==r.t1),r);}
// слияние
r=E(`(()=>{const a={updatedAt:5,done:{},act:{x:{start:'d',base:1,sk:[{at:1}]}}},b={updatedAt:9,done:{},act:{x:{start:'d',base:1,sk:[{at:2}]}}};const m=auMerge(a,b),o=auMerge({updatedAt:9,done:{},act:{x:{start:'n',base:1}}},a);
 const s=mergeSk({start:'d',upd:1,done:{1:1},sk:{2:1}},{start:'d',upd:2,done:{},sk:{3:1}});const g=mergeG2;return [m.act.x.sk.length,m.updatedAt,o.act.x.sk===undefined,Object.keys(s.sk).join(),JSON.stringify(mergeSk({start:'d',upd:1,done:{1:1},max:{}},{start:'d',upd:2,done:{},max:{}}))]})()`);ok('слияние',r[0]===2&&r[1]===9&&r[2]&&r[3]==='2,3',r);
await new Promise(q=>setTimeout(q,300));ok('без ошибок JS',!a.errs.length,a.errs.slice(0,4));console.log(P+' pass, '+F+' fail');process.exit();})().catch(e=>{console.error(e);process.exit(1)});
