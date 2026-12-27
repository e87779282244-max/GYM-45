/* «Неделя на пределе» (стрит воркаут, 5 уровней): числа плана, день недели, ход тренировки, смена уровня, перерыв, архив. Браузер не нужен:
   npm i jsdom (в любой папке) && NODE_PATH=эта_папка/node_modules node tests/week7_check.js index.html   (V=1 — показать все строки) */
const {JSDOM,VirtualConsole}=require("jsdom"),fs=require("fs");
/* исходный план: столбец → 7 дней (пн…вс); здесь переписан отдельно от приложения, чтобы поймать опечатку */
const SRC={
5:["отжимания 4×15, приседания 3×20, планка 60","подтягивания 3×8, бёрпи 3×12, скалолаз 3×30","отжимания 4×15, выпады 3×15, скручивания 3×25","подтягивания 4×8, брусья 3×10, джек 3×40","отжимания 4×15, приседания 3×20, скалолаз 3×30","бёрпи 3×12, выпады 3×15, скручивания 3×25","планка 60, подтягивания 3×8, джек 3×40"],
4:["отжимания 4×15, приседания 3×20, планка 60","подтягивания 3×8, бёрпи 3×12, выпады 3×15","отжимания 4×15, брусья 3×10, скручивания 3×25","подтягивания 3×8, приседания 3×20, скалолаз 3×40","отжимания 4×15, выпады 3×15, джек 3×40","бёрпи 3×12, брусья 3×10, скручивания 3×25","планка 60, подтягивания 3×6, приседания 3×20"],
3:["отжимания 4×12, приседания 3×15, планка 45","подтягивания 3×6, бёрпи 3×10, выпады 3×12","отжимания 4×12, брусья 3×8, скручивания 3×20","подтягивания 3×6, приседания 3×15, скалолаз 3×25","отжимания 4×12, выпады 3×12, джек 3×30","бёрпи 3×10, брусья 3×8, скручивания 3×20","планка 45, подтягивания 3×6, приседания 3×15"],
2:["отжимания 3×12, приседания 3×15, планка 45","подтягивания 3×5, бёрпи 3×8, выпады 3×12","отжимания 3×12, брусья 3×8, скручивания 3×18","подтягивания 3×5, приседания 3×15, скалолаз 3×20","отжимания 3×12, выпады 3×12, джек 3×25","бёрпи 3×8, брусья 3×8, скручивания 3×18","планка 45, подтягивания 3×5, приседания 3×15"],
1:["отжимания 3×10, приседания 3×12, планка 30","подтягивания 3×4, бёрпи 3×6, выпады 3×10","отжимания 3×10, брусья 3×6, скручивания 3×15","подтягивания 3×4, приседания 3×12, скалолаз 3×15","отжимания 3×10, выпады 3×10, джек 3×20","бёрпи 3×6, брусья 3×6, скручивания 3×15","планка 30, подтягивания 3×4, приседания 3×12"]};
const NM={"отжимания":"Отжимания от пола","приседания":"Приседания","планка":"Планка","подтягивания":"Подтягивания","бёрпи":"Бёрпи","выпады":"Выпады","брусья":"Отжимания на брусьях","скручивания":"Скручивания","скалолаз":"Скалолаз","джек":"Прыжки «Джек»"};
const errs=[],vc=new VirtualConsole();vc.on("jsdomError",e=>{if(!/Not implemented|Could not load/.test(e.message))errs.push(e.message);});vc.on("error",(...a)=>errs.push(a.map(x=>x&&x.stack||x).join(" ").slice(0,300)));
let P=0,F=0;const ok=(n,c,x)=>{c?P++:F++;if(!c||process.env.V)console.log((c?"PASS ":"FAIL ")+n+(x!==undefined?" · "+JSON.stringify(x):""));};
(async()=>{
 const d=new JSDOM(fs.readFileSync(process.argv[2],"utf8"),{url:"http://localhost/",runScripts:"dangerously",pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
  w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.matchMedia=()=>({matches:false,addListener(){},addEventListener(){}});w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=()=>{};w.HTMLMediaElement.prototype.load=()=>{};w.fetch=()=>Promise.reject(new Error("net"));w.HTMLCanvasElement.prototype.getContext=()=>null;}});
 await new Promise(r=>setTimeout(r,900));const E=x=>d.window.eval(x);
 E("el('login').style.display='none';localStorage.clear()");
 // 1. числа: понедельник 04.01.2027, 28 дней, 5 уровней
 for(const lv of [1,2,3,4,5]){let bad=[];for(let day=1;day<=28;day++){
   const want=SRC[lv][(day-1)%7].split(", ").map(x=>{const m=x.match(/^(\S+) (?:(\d)×)?(\d+)$/);return [NM[m[1]],m[2]?m[2]+" × "+m[3]:m[3]+" с"];});
   const q=E(`(()=>{const p=w7Plan(${day},{start:"2027-01-04",t:{lvl:${lv}}});return {show:p.w.show,n:p.w.circles,circ:p.w.circ,wk:p.week,name:p.w.name,heads:p.w.circ.map((x,i)=>p.w.circHead(i))}})()`);
   const flat=want.flatMap(([n,v])=>{const m=v.match(/^(\d) × (\d+)$/);return m?Array(+m[1]).fill([n,m[2]]):[[n,v]];});
   if(JSON.stringify(q.show)!==JSON.stringify(want)||JSON.stringify(q.circ.map(x=>x[0]))!==JSON.stringify(flat)||q.n!==flat.length||q.wk!==Math.ceil(day/7)||q.heads.length!==q.n)bad.push([day,q.show]);}
  ok("уровень "+lv+": 28 дней совпадают с планом",!bad.length,bad.length?bad[0]:undefined);}
 // 2. день недели = настоящему
 let r=E(`["2027-01-04","2027-01-06","2027-01-10"].map(s=>w7Plan(1,{start:s,t:{lvl:1}}).title.split(" ·")[0]+"/"+w7Plan(2,{start:s,t:{lvl:1}}).title.split(" ·")[0])`);
 ok("старт в пн, ср, вс",r.join()==="Понедельник/Вторник,Среда/Четверг,Воскресенье/Понедельник",r);
 // 3. картинки и замена у каждого упражнения
 r=E(`Object.values(W7N).map(x=>x[0]).filter(n=>!MEDIA[n]||!subCat(n))`);ok("у всех упражнений есть картинка и замена",!r.length,r);
 // 4. путь пользователя: список → программа → уровень → старт → тренировка → сохранение
 r=E(`(()=>{renderSw();show('sw');const b=[...el('swList').querySelectorAll('.disc')].filter(x=>x.textContent.includes('Неделя на пределе'));const o={n:b.length};b[0].click();o.scr=currentScreen;o.title=el('ppTitle').textContent;
  o.chips=[...el('ppFields').querySelectorAll('button')].map(x=>x.textContent);el('ppBegin').click();o.block=!ppGet('week7').start;
  el('ppFields').querySelector('[data-v="3"]').click();el('ppBegin').click();o.start=ppGet('week7').start===localDate();o.note=el('ppDay').textContent.includes('Уровень 3');o.day=el('ppDay').querySelector('.sk-title').textContent;
  o.cal=el('ppCal').children.length;o.mp=mpList().find(x=>x.k==='pp:week7').s;
  el('ppGo').click();o.scr2=currentScreen;o.rows=el('swcMoves').querySelectorAll('.sw-mv').length;o.imgs=el('swcMoves').querySelectorAll('.sw-mv img').length;const need=SWS.cur.circles;el('swStart').click();for(let i=0;i<need;i++)el('swLap').click();o.done=swDone();el('swFinish').click();
  const h=safe.get().slice(-1)[0];o.h=[h.name,h.circles===need,h.pct,h.unit];o.saved=ppGet('week7').done[1].p;return o})()`);
 ok("список, выбор уровня, старт",r.n===1&&r.scr==="pp"&&r.title==="Неделя на пределе · челлендж"&&r.chips.length===5&&r.block&&r.start&&r.note&&r.cal===28,r);
 ok("тренировка пройдена и сохранена",r.scr2==="swc"&&r.rows===3&&r.imgs===3&&r.done&&/^Неделя на пределе · ур. 3 · /.test(r.h[0])&&r.h[1]&&r.h[2]===100&&r.saved===100,r);
 // 5. смена уровня по ходу не трогает сделанное
 r=E(`(()=>{openPP('week7');const a=JSON.stringify(ppGet('week7').done),h=localStorage.getItem(KEY);el('ppFields').querySelector('[data-v="5"]').click();const t=ppGet('week7');return [t.t.lvl,JSON.stringify(t.done)===a,localStorage.getItem(KEY)===h,!!t.start,el('ppDay').textContent.includes('Уровень 5')]})()`);
 ok("смена уровня",r.join()==="5,true,true,true,true",r);
 // 6. перерыв 14+ дней: предлагаем уровень ниже, на первом — только «сначала»
 r=E(`(()=>{const s=ppGet('week7');s.start=addDays(localDate(),-20);s.done={1:{p:100,ts:1}};ppSave('week7',s);ppCur='week7';sbCheck('pp');const a=el('sbLow')&&el('sbLow').textContent;el('sbLow').click();const l=ppGet('week7').t.lvl,dn=Object.keys(ppGet('week7').done).length;s.t.lvl=1;const x=ppGet('week7');x.t.lvl=1;ppSave('week7',x);localStorage.removeItem(SBK);sbCheck('pp');const no=!el('sbLow')&&!!el('sbRe');el('sbGo').click();return [a,l,dn,no]})()`);
 ok("перерыв",/Тяжёлый/.test(r[0])&&r[1]===4&&r[2]===1&&r[3],r);
 // 7. завершение цикла: в архив, уровень остаётся
 r=E(`(()=>{const m=ppArchive('week7'),a=parGet().slice(-1)[0],t=ppGet('week7');return [m,a.title,a.total,a.done,t.start,t.t.lvl]})()`);ok("архив",r[1]==="Неделя на пределе · челлендж"&&r[2]===28&&r[3]===1&&r[4]===null&&r[5]===1,r);
 // 8. другим программам «снизить уровень» не добавилось
 r=E(`(()=>{const s=ppGet('seal31');s.t.lvl=2;s.start=localDate();ppSave('seal31',s);ppCur='seal31';return sbInfo('pp').low})()`);ok("другие программы без изменений",r==="",r);
 ok("ошибок JS нет",!errs.length,errs.slice(0,3));
 console.log(P+"/"+(P+F));process.exit(F?1:0);})();
