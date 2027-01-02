/* Календарь «По программе»: для каждой программы даты серии сверяются с планом, файл .ics разворачивается обратно в даты,
   смена программы / дней / перерыв дают предложение обновить, старая серия названа. Браузер не нужен, запуск как у skip_check.js:
   NODE_PATH=…/node_modules node tests/cal_prog_check.js index.html   (V=1 — показать все строки) */
const {JSDOM,VirtualConsole}=require("jsdom"),fs=require("fs");
let P=0,F=0;const ok=(n,c,x)=>{c?P++:F++;if(!c||process.env.V)console.log((c?"PASS ":"FAIL ")+n+(x!==undefined?" · "+JSON.stringify(x):""));};
const boot=async(ua,now)=>{const errs=[],vc=new VirtualConsole();vc.on("jsdomError",e=>{if(!/Not implemented|Could not load/.test(e.message))errs.push(e.message);});vc.on("error",(...a)=>errs.push(a.map(x=>x&&x.stack||x).join(" ").slice(0,300)));
 const d=new JSDOM(fs.readFileSync(process.argv[2],"utf8"),{url:"http://localhost/",runScripts:"dangerously",pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
  /* управляемые часы */
  const D=w.Date;w.__now=Date.parse(now);const S=Date.now();class C extends D{constructor(...a){if(a.length)super(...a);else super(w.__now+Date.now()-S);}static now(){return w.__now+Date.now()-S;}};w.Date=C;
  if(ua)Object.defineProperty(w.navigator,"userAgent",{get:()=>ua});
  w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addListener(){},addEventListener(){}});w.fetch=()=>Promise.reject(new Error("net"));w.HTMLCanvasElement.prototype.getContext=()=>null;
  w.__blob="";w.URL.revokeObjectURL=()=>{};w.Blob=class{constructor(a){this.t=a.join("");}};w.URL.createObjectURL=b=>{w.__blob=b.t;return "blob:x";};}});
 await new Promise(r=>setTimeout(r,800));const E=x=>d.window.eval(x);E("el('login').style.display='none';window.calGo=function(){};calGo=window.calGo");return {E,errs,w:d.window};};
/* развернуть .ics в даты (независимо от кода приложения) */
const WD=["SU","MO","TU","WE","TH","FR","SA"],iso=d=>d.toISOString().slice(0,10);
let exd=0,maxSer=0;const ser=t=>(t.match(/BEGIN:VEVENT/g)||[]).length;
function expand(t){VZ=vtz(t);if(/EXDATE/.test(t))exd++;maxSer=Math.max(maxSer,ser(t));const u=t.match(/^UID:.*$/gm)||[];if(new Set(u).size!==u.length)throw new Error("одинаковые UID");
 return [].concat(...t.split("BEGIN:VEVENT").slice(1).map(one)).sort();}
/* строгий разбор: время с TZID, пояс описан верно, конец серии — UNTIL в UTC позже последней и раньше следующей тренировки */
let bad=[];const TZN=Intl.DateTimeFormat().resolvedOptions().timeZone;
function vtz(t){return (t.match(/BEGIN:(STANDARD|DAYLIGHT)[\s\S]*?END:\1/g)||[]).map(x=>{const g=k=>(x.match(new RegExp("^"+k+":(.*)$","m"))||[])[1].trim(),o=g("TZOFFSETTO");return {s:g("DTSTART"),o:(o[0]==="-"?-1:1)*(+o.slice(1,3)*60+ +o.slice(3,5))};}).sort((a,b)=>a.s<b.s?-1:1);}
let VZ=[];function one(t){const g=k=>(t.match(new RegExp("^"+k+"[:;](.*)$","m"))||[])[1],m=/^TZID=([^:]+):(\d{8}T\d{6})/.exec(g("DTSTART"))||[],s=m[2]||"",r=g("RRULE"),d=new Date(s.slice(0,4)+"-"+s.slice(4,6)+"-"+s.slice(6,8)+"T12:00Z"),h=s.slice(9,11)+":"+s.slice(11,13);
 if(m[1]!==TZN)bad.push("пояс "+m[1]);if(!/^DTEND;TZID=/m.test(t))bad.push("DTEND");
 const abs=x=>{const z=VZ.filter(q=>q.s<=x.replace(/-/g,"")+"T"+h.replace(":","")+"00").pop(),real=new Date(x+"T"+h+":00").getTime(),calc=Date.parse(x+"T"+h+":00Z")-z.o*60000;if(real!==calc)bad.push("смещение "+x);return real;};
 if(!r){abs(iso(d));return [iso(d)];}if(/COUNT/.test(r))bad.push("COUNT");const R=Object.fromEntries(r.trim().split(";").map(x=>x.split("="))),out=[],U=R.UNTIL?Date.parse(R.UNTIL.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/,"$1-$2-$3T$4:$5:$6Z")):null;
 if(R.UNTIL&&!(U>0))bad.push("UNTIL "+R.UNTIL);for(let i=0;out.length<(U?4000:60)&&i<4000;i++){const q=new Date(+d+i*864e5);if(R.FREQ==="WEEKLY"?R.BYDAY.split(",").includes(WD[q.getUTCDay()]):i%(+R.INTERVAL||1)===0){if(U&&abs(iso(q))>U)break;out.push(iso(q));}}return out;}
(async()=>{const a=await boot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)","2027-01-02T12:00:00Z"),{E,w}=a;
const add=(D,n)=>{const d=new Date(D+"T12:00Z");d.setUTCDate(d.getUTCDate()+n);return iso(d);},wd=D=>WD[new Date(D+"T12:00Z").getUTCDay()];
const T=E("localDate()");ok("часы",T==="2027-01-02",T);
const act=`window.A=function(id,o){const v=auSt();v.act=Object.assign({},v.act,{[id]:Object.assign({start:localDate(),base:0},o)});auSave(v);};window.H=function(d,name,x){const h=safe.get();h.push(Object.assign({date:d,name:name||'T',vol:1,log:{},st:String(Math.random())},x));safe.set(h);}`;E(act);
const go=(k)=>{E(`calOpen(null,${k?`'${k}'`:"undefined"})`);return E("({mode:el('calMode').querySelector('.on').dataset.m,pn:el('calPn').textContent,pp:el('calPp').textContent,old:el('calOld').textContent,days:[...el('calPd').querySelectorAll('.on')].map(b=>b.dataset.pk).join(),first:document.querySelector('#coolModal .btn').id,g:el('calG').hidden?null:el('calG').getAttribute('href')})");};
const press=()=>{w.__blob="";E("el('calI').click()");return w.__blob;},ban=()=>E("(renderToday(),el('tdCalShift')?el('tdCalShift').querySelector('span').textContent:null)");
// ---- пустое приложение
let r=go();ok("без программы: «Дни недели», не мешает",r.mode==="week",r);E("el('calMode').querySelector('[data-m=prog]').click()");ok("без программы: объяснение вместо ошибки",/нет активной программы/.test(E("el('calPn').textContent"))&&press()==="");ok("без календаря — подсказок нет",ban()===null);
// ---- все авторские программы
const NW={fbn:3,phil:6,wl:4,cbum:6,wave9:4,y3t:5,bts:5,jpcm:5,jc:6,hd:3,hiit:6,ft:4,fst7:5,dc:3,bg:4,slpp:5,pbx2:6,blft:5,bp180b:3,bp180a:3,faleev:3,baza:3,slwsf:4,slprep:3,sl55:4,slblat:4,ta:2,pl5:3};
for(const id of E("auAll().filter(p=>p.plan).map(p=>p.id)")){E(`localStorage.clear();A('${id}')`);r=go();const t=press(),D=expand(t),tot=E(`auTotal(auAll().find(p=>p.id==='${id}'))`);
 const plan=E("calPlan(mpList()[0],calCfg()).dates");let g=JSON.stringify(D)===JSON.stringify(plan)&&r.mode==="prog"&&r.first==="calI"&&/TRIGGER:-PT30M/.test(t)&&new Set(D).size===D.length;
 if(id!=="opwave"){g=g&&r.days.split(",").length===NW[id]&&D.every(d=>r.days.split(",").includes(wd(d)))&&(tot?D.length===tot:D[D.length-1]<=add(T,84)&&D[D.length-1]>add(T,75));}
 ok("au:"+id,g,g?undefined:{r,D:D.slice(0,8),n:D.length,tot});ok("au:"+id+" после добавления — без подсказки",ban()===null,ban());}
// ---- Тёмная Скорбь: отдых 1/2/3 дня по тяжести
E("localStorage.clear();A('opwave')");r=go();let D=expand(press());const gaps=D.slice(1,13).map((d,i)=>(Date.parse(d)-Date.parse(D[i]))/864e5);ok("Тёмная Скорбь: отдых 1,2,3 дня",gaps.join()==="1,1,1,1,2,2,2,2,3,3,3"&&D.length===12&&D[0]===T&&r.g===null&&ser(w.__blob)<=4,{gaps,r});
// тренировка по графику — тихо; на день позже — «График сдвинулся»
const own=(n)=>`H(localDate(),OW_DAYS[${n}].name,{au:{id:'opwave',w:0}})`;
E(own(0));ok("тренировка в срок — молчит",ban()===null,ban());w.__now+=2*864e5;E(own(1));let b=ban();ok("позже на день — предлагает пересчитать",/График сдвинулся: следующая тренировка — вт, 5 янв/.test(b||""),b);
E("el('tdCalFix').click()");ok("окно называет старую серию",/Сначала удали старую серию/.test(E("el('calOld').textContent"))&&/«Тренировка · Тёмная Скорбь», по дням программы в 18:00/.test(E("el('calOld').textContent")),E("el('calOld').textContent"));
const u1=press();D=expand(u1);ok("новая серия с новой даты",D[0]==="2027-01-05",D.slice(0,3));ok("после обновления — тихо, старая ещё в списке",ban()===null&&/Уже в календаре/.test(E("el('calOld').textContent"))&&/Сначала удали/.test(E("el('calOld').textContent")));
E("el('calOld').querySelector('[data-old]').click()");ok("«Удалено» убирает старую",!/Сначала/.test(E("el('calOld').textContent"))&&/Уже в календаре/.test(E("el('calOld').textContent")));
w.__now+=864e5;const u2=press();ok("UID каждый раз новый",u1.match(/UID:(.*)/)[1]!==u2.match(/UID:(.*)/)[1]);
// ---- GVT
w.__now-=3*864e5;E(`localStorage.clear();(()=>{const v=g2Store(),P=g2New({});P.st[0].setup=true;P.rest=1;v.progs.push(P);v.activeId=P.id;g2Save(v);})()`);r=go();D=expand(press());ok("GVT: каждые 2 дня",D[0]===T&&D[1]===add(T,2)&&D[2]===add(T,4)&&/INTERVAL=2;UNTIL=/.test(w.__blob)&&/recur=RRULE/.test(r.g),{r,D:D.slice(0,4)});
E("(()=>{const v=g2Store();g2Active(v).rest=2;g2Save(v)})()");
// ---- смена программы
E(`(()=>{const v=g2Store();v.progs[0].status='done';v.activeId=null;g2Save(v)})()`);b=ban();ok("программа завершена, новой нет",/German Volume Training» завершена/.test(b),b);
E("A('fbn')");b=ban();ok("программа сменилась",/Программа сменилась на «Фулбади для новичков»/.test(b),b);E("el('tdCalFix').click()");ok("старая — GVT, выбрана новая",/German Volume Training», каждые 2 дня в 18:00/.test(E("el('calOld').textContent"))&&/Фулбади/.test(E("el('calPn').textContent")),E("el('calOld').textContent"));
press();ok("после обновления тихо",ban()===null);ok("в файле — новая программа",/SUMMARY:Тренировка · Фулбади/.test(w.__blob));
// параллельная программа: предложить один раз, можно отказаться
E("skSave(Object.assign(skGet(),{start:localDate()}))");b=ban();ok("вторая программа — предлагает добавить",/Поставить в календарь дни программы «Выживший»/.test(b),b);E("el('tdCalNo').click()");ok("✕ — больше не спрашивает",ban()===null);
go("sotka");D=expand(press());ok("две серии рядом, первая не считается старой",E("calRaw().sy.length")===2&&!/Фулбади/.test(E("el('calOld').textContent")),E("el('calOld').textContent"));
// ---- программы по дням: даты = план
ok("Выживший: отдых пропущен",D[0]===T&&!D.includes(add(T,5))&&D.includes(add(T,6))&&!D.includes(add(T,98))&&D[D.length-1]===add(T,99)&&D.length===100-13-1,D.length);
for(const id of E("Object.keys(PP)"))for(const l of id==="week7"?[1,6,11]:[0]){E(`localStorage.clear();(()=>{const s=ppGet('${id}'),P=PP['${id}'];P.fields.forEach(f=>s.t[f[0]]=f[2]?+f[2][0][0]:8);if(${l})s.t.lvl=${l};s.start=addDays(localDate(),-3);ppSave('${id}',s)})()`);r=go();D=expand(press());
 const X=E(`(()=>{const s=ppGet('${id}'),P=PP['${id}'],o=[];for(let d=4;d<=P.total;d++){const q=P.plan(d,s);if(q.type!=='rest'||/^Тренировка/.test(q.title))o.push(addDays(s.start,d-1));}return o})()`);ok("pp:"+id+(l||""),JSON.stringify(id==="bb12"?X.slice(0,D.length):X)===JSON.stringify(D)&&D.length>(id==="bb12"?30:0)&&ban()===null,{n:D.length,x:X.length,r});
 if(l===6)ok("возрастной план: воскресенье — отдых",D.every(d=>wd(d)!=="SU")&&/BYDAY=MO,TU,WE,TH,FR,SA/.test(w.__blob));
 if(l===1){E("(()=>{const s=ppGet('week7');s.t.lvl=6;ppSave('week7',s)})()");b=ban();ok("сменился уровень — другие дни",/Дни программы «Неделя на пределе» изменились/.test(b),b);}}
// ---- остальные
const mk={w531:["MO,TU,TH,FR","(()=>{const v=w5Store(),now=w5Now();v.cycles.push({id:'w5-x',createdAt:now,updatedAt:now,start:localDate(),n:1,phase:'classic',days:4,variant:'v1',assist:'bbb',inc:'std',warm:true,step:2.5,tm:{press:50,dead:150,bench:90,squat:120},rm1:{},recs:[]});v.activeId='w5-x';w5Save(v);})()"],
 lz:["MO,WE,FR","(()=>{const now=w5Now(),v=lzStore(),cfg={mu:'rings'};LZ_ORDER.forEach(q=>cfg[q]={rm:50});v.progs.push({id:'lz-1',createdAt:now,updatedAt:now,start:localDate(),cfg,recs:[]});v.activeId='lz-1';lzSave(v);})()"],
 tx:["MO,WE,FR","(()=>{const now=w5Now(),v=txStore();v.progs.push({id:'tx-1',createdAt:now,updatedAt:now,start:localDate(),cfg:{t:{sq:120,bp:90,pr:60,dl:150,pc:0},days:3,mode:'std',pc:'pc'},recs:[]});v.activeId='tx-1';txSave(v);})()"],
 cj:["MO,WE,FR,SA","(()=>{const now=w5Now(),v=cjStore();v.progs.push({id:'cj-1',createdAt:now,updatedAt:now,start:localDate(),cfg:{rm:{sq:180,bp:120,dl:200}},recs:[]});v.activeId='cj-1';cjSave(v);})()"],
 cf:["MO,WE,FR","cfProgStart(CF_CATS[0].k,3,1)"],rr:["MO,WE,FR","localStorage.setItem(RRK,JSON.stringify(Object.assign(rrGet(),{sessions:1})))"],hc:["MO,WE,FR","localStorage.setItem(HCK,JSON.stringify(Object.assign(hcGet(),{sessions:1})))"],
 my:["MO,TU,TH,FR","(()=>{const v=myStore();v.progs.push({id:'my-1',name:'A<b>',sec:'body',pw:4,days:['A','B'].map(n=>({name:n,ex:[{n:'Жим лёжа',sets:3,lo:8,hi:12,rest:90}]}))});v.act='my-1';mySave(v);})()"]};
for(const k in mk){E("localStorage.clear();"+mk[k][1]);r=go();D=expand(press());ok(k,r.mode==="prog"&&r.days===mk[k][0]&&D.length>5&&D.every(d=>mk[k][0].split(",").includes(wd(d)))&&ban()===null&&!/<b>/.test(r.pn.replace("A<b>","")),{r,D:D.slice(0,4)});}
E("localStorage.clear();(()=>{const v=lwStore();v.act={id:'lw-1',from:'cbum',start:localDate(),n:6,done:0,last:''};lwSave(v);})()");go();D=expand(press());ok("лёгкая неделя: через день, 6 тренировок",D.length===6&&D[1]===add(T,2),D);
// ---- свои дни недели, время, число тренировок
E("localStorage.clear();A('fbn')");go();E("['MO','TU','WE','TH'].forEach(k=>el('calPd').querySelector('[data-pk='+k+']').click())");E("el('calT').value='08:00';el('calT').oninput()");D=expand(press());ok("дни можно поменять: вт чт пт, 8:00",[...new Set(D.map(wd))].sort().join()==="FR,TH,TU"&&/DTSTART;TZID=[^:]+:\d+T080000/.test(w.__blob)&&D.length===24,[...new Set(D.map(wd))]);
ok("выбор запомнен",go().days==="TU,TH,FR"&&/Уже в календаре/.test(go().old));E("el('calT').value='09:00';el('calT').oninput()");ok("другое время — просит удалить старую",/Сначала удали/.test(E("el('calOld').textContent"))&&/в 08:00/.test(E("el('calOld').textContent")));
w.__now+=70*864e5;b=ban();ok("серия кончилась, программа идёт",/закончились/.test(b||""),b);w.__now-=70*864e5;
// после тренировки сегодня серия с завтра
E("localStorage.clear();A('phil');H(localDate(),'x')");go();D=expand(press());ok("сегодня уже тренировался — серия не с сегодня",D[0]>T,D[0]);
// число тренировок в неделю изменилось: Девятый вал 4 → 3
E("localStorage.clear();A('wave9')");go();press();E("(()=>{const v=auSt();v.act.wave9.sk=Array.from({length:24},(_,i)=>({at:i+1}));auSave(v)})()");b=ban();ok("4 → 3 в неделю",/теперь 3 тренировки в неделю, в календаре 4/.test(b||""),b);
// ---- старые настройки (до этой версии)
E(`localStorage.clear();A('fbn');localStorage.setItem(CALK,JSON.stringify({mode:'week',days:['SU','TU','TH'],time:'08:00',dur:75,rem:30,start:'2026-12-10',rest:2,added:true,addedAt:'2026-12-12T05:00:00Z',seq:1}))`);b=ban();ok("старая серия вручную — предложение",/Поставить в календарь дни программы «Фулбади/.test(b||""),b);
E("el('tdCalFix').click()");r=E("({d:[...el('calPd').querySelectorAll('.on')].map(b=>b.dataset.pk).join(),t:el('calT').value,o:el('calOld').textContent})");ok("старые дни и время сохранены, про старую серию сказано",r.d==="TU,TH,SU"&&r.t==="08:00"&&/добавлена 12\.12/.test(r.o),r);
press();ok("готово — тихо",ban()===null);
// вручную
E("el('calMode').querySelector('[data-m=week]').click()");ok("вручную: программа станет старой",/Сначала удали/.test(E("el('calOld').textContent")));press();r=go();ok("ручной режим запомнен, своя серия не «старая»",r.mode==="week"&&/Уже в календаре: вт, чт, вс/.test(r.old)&&ban()===null,r);
// спецрежим: прежний пересчёт работает
E(`localStorage.clear();A('fbn');localStorage.setItem(CALK,JSON.stringify({mode:'rest',rest:2,start:'2026-12-23',days:[],time:'18:00',dur:75,rem:30,added:true,addedAt:'2026-12-23T00:00:00Z',seq:1}));H(localDate(),'x')`);b=ban();ok("спецрежим: «График сдвинулся»",/График сдвинулся/.test(b||""),b);E("el('tdCalFix').click()");ok("спецрежим: дата новой серии",E("el('calS').value")===add(T,3)&&E("calCfg().mode")==="rest");
// ---- уже стоит (в том числе поставлено вручную на те же дни): главная молчит, окно не просит добавлять
E("localStorage.clear();A('opwave');calOpen()");press();ok("дни совпадают — тихо",ban()===null&&/Уже в календаре/.test(E("el('calOld').textContent"))&&!/ошибк/.test(E("el('coolModal').textContent")));
// пояс с переводом часов: 9:00 остаётся 9:00
ok("описание пояса",E("calVtz('X',Date.parse('2027-01-02T12:00:00Z'),Date.parse('2027-12-30T12:00:00Z')).join()").startsWith("BEGIN:VTIMEZONE,TZID:X,BEGIN:"));
ok("старая из нескольких серий — сказано сколько",(E("el('calT').value='07:00';el('calT').oninput()"),/серий: \d, удали каждую/.test(E("el('calOld').textContent"))),E("el('calOld').textContent"));
// «Я удалил их из календаря»
go();E("el('calOld').querySelector('[data-gone]')?el('calOld').querySelector('[data-gone]').click():(el('calT').value='18:00',el('calT').oninput(),el('calOld').querySelector('[data-gone]').click())");ok("«Я удалил» — можно ставить заново",!/Уже в календаре/.test(E("el('calOld').textContent"))&&E("calRaw().sy.length")===0);
// ---- несколько программ: берём ту, по которой тренируются, а не ту, что ближе по дате
E("localStorage.clear();A('fbn',{start:addDays(localDate(),-10)});H(addDays(localDate(),-1),'x',{au:{id:'fbn',w:0}});(()=>{const s=ppGet('week7');s.t.lvl=3;s.start=addDays(localDate(),-4);ppSave('week7',s)})()");r=go();
ok("выбрана программа последней тренировки",/Фулбади/.test(r.pn)&&r.days==="MO,WE,FR",r);E("el('calP').value='pp:week7';el('calP').onchange()");let q=E("el('calPn').textContent");ok("ежедневная программа — сказано прямо",/«Неделя на пределе»: каждый день, без выходных/.test(q)&&/дней отдыха в ней нет/.test(q)&&/Выбери её в списке/.test(q),q);
ok("ручной выбор запомнен",/Неделя на пределе/.test(go().pn));
ok("в файлах нет EXDATE, серий не больше 4",exd===0&&maxSer<=4,{exd,maxSer});
ok("пояс, UNTIL и последняя дата во всех файлах",!bad.length,[...new Set(bad)].slice(0,6));
ok("без ошибок JS",!a.errs.length,a.errs.slice(0,4));console.log(P+" pass, "+F+" fail");process.exit(F?1:0);})().catch(e=>{console.error(e);process.exit(1);});
