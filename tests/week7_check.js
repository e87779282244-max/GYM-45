/* «Неделя на пределе» (стрит воркаут, 5 уровней, 5 планов по возрасту, 28 дней для новичков): числа плана, день недели, ход тренировки, смена уровня, перерыв, архив. Браузер не нужен:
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
/* планы по возрасту: исходные списки (англ.) по столбцам, отдельно от приложения */
const A="Push-up, Flutter Kick, Burpee, Pull-up, Wall Sit, Mountain Climber, Chin-up, Jump Squat",B="Burpee, Side Plank, Wide-grip Pull-up, Skater Jump, Dead Bug, Pike Push-up, Crab Walk, Bicycle Crunch",C="Plank, Bear Crawl, V-up, Tricep Dip, High Knees, Inverted Row, Lunge, L-sit",D="Box Jump, Arch Hold, T Push-up, Walking Lunge, Bar Dip, Inchworm, Star Jump, Diamond Push-up",E5="Squat Thrust, Superman, Clap Push-up, Duck Walk, Leg Raise, Muscle-up, Step-up, Hollow Hold",F6="Single-leg Squat, Scissor Kick, Handstand Hold, Reverse Lunge, Commando Pull-up, Tuck Jump, Spiderman Crawl, Decline Push-up",G="Hollow Body Hold, Bulgarian Split Squat, Shoulder Tap, Broad Jump, Ring Dip, High Crawl, Archer Push-up, Sit-up",H="Lateral Lunge, Front Lever Hold, Butt Kicks, Staggered Push-up, Low Crawl, Crunch, Bench Dip, Pike Shoulder Press",I="Wide Push-up, Turkish Get-up, Negative Pull-up, Lateral Jump, 8-count Body Builder, Tuck Planche, Incline Push-up, Sprawl",J="Manmaker, Plyometric Lunge, Wall Handstand, L-sit Pull-up, Squat, Inchworm, Star Jump, Diamond Push-up";
const AGE={6:["25–30 лет",[G,I,H,J,C,F6]],7:["30–40 лет",[A,B,C,D,E5,F6]],8:["40–45 лет",[G,H,I,A,B,J]],9:["45–50 лет",[B,C,F6,E5,D,A]],10:["50+",[D,H,F6,J,I,G]]};
const EN={"Push-up":"Отжимания от пола","Flutter Kick":"Махи ногами лёжа","Burpee":"Бёрпи","Pull-up":"Подтягивания","Wall Sit":"Стульчик у стены","Mountain Climber":"Скалолаз","Chin-up":"Подтягивания обратным хватом","Jump Squat":"Приседания с выпрыгиванием","Side Plank":"Боковая планка (на каждую сторону)","Wide-grip Pull-up":"Подтягивания широким хватом","Skater Jump":"Боковые перескоки с ноги на ногу","Dead Bug":"Пресс «мёртвый жук»","Pike Push-up":"Отжимания «щукой»","Crab Walk":"Походка краба","Bicycle Crunch":"Велосипед","Plank":"Планка","Bear Crawl":"Медвежья походка","V-up":"Книжечка","Tricep Dip":"Обратные отжимания","High Knees":"Бег с высокими коленями","Inverted Row":"Австралийские подтягивания","Lunge":"Выпады","L-sit":"Удержание уголка","Box Jump":"Прыжки на тумбу","Arch Hold":"Удержание прогиба на животе","T Push-up":"Отжимания с разворотом в сторону","Walking Lunge":"Выпады в ходьбе","Bar Dip":"Отжимания на брусьях","Inchworm":"Проходка руками «гусеница»","Star Jump":"Прыжки «звезда»","Diamond Push-up":"Алмазные отжимания","Squat Thrust":"Полубёрпи","Superman":"«Супермен» на животе","Clap Push-up":"Отжимания с хлопком","Duck Walk":"Гусиная походка","Leg Raise":"Подъёмы ног лёжа","Muscle-up":"Выход силой","Step-up":"Зашагивания на тумбу","Hollow Hold":"Удержание «лодочка» на спине","Hollow Body Hold":"Удержание «лодочка» на спине","Single-leg Squat":"Пистолетик (поочерёдно)","Scissor Kick":"Ножницы лёжа","Handstand Hold":"Стойка на руках","Reverse Lunge":"Выпады назад","Commando Pull-up":"Подтягивания «коммандо»","Tuck Jump":"Прыжки с коленями к груди","Spiderman Crawl":"Ползком «человек-паук»","Decline Push-up":"Отжимания с ногами на возвышении","Bulgarian Split Squat":"Болгарские сплит-приседания","Shoulder Tap":"Касания плеч в упоре лёжа","Broad Jump":"Прыжки в длину с места","Ring Dip":"Отжимания на кольцах (как на брусьях)","High Crawl":"Ползком на предплечьях и коленях","Archer Push-up":"Отжимания лучника","Sit-up":"Подъёмы корпуса","Lateral Lunge":"Выпады в сторону","Front Lever Hold":"Передний вис","Butt Kicks":"Бег с захлёстом","Staggered Push-up":"Отжимания со смещёнными руками","Low Crawl":"Ползком по-пластунски","Crunch":"Скручивания","Bench Dip":"Обратные отжимания от скамьи","Pike Shoulder Press":"Жим от плеч «щукой»","Wide Push-up":"Отжимания, широкая постановка","Turkish Get-up":"Турецкий подъём","Negative Pull-up":"Негативные подтягивания (5 с вниз)","Lateral Jump":"Прыжки боком через линию","8-count Body Builder":"Бодибилдер на 8 счётов","Tuck Planche":"Планш в группировке","Incline Push-up":"Отжимания с руками на возвышении","Sprawl":"Спрол","Manmaker":"Мэнмейкер","Plyometric Lunge":"Выпады со сменой ног в прыжке","Wall Handstand":"Стойка на руках у стены","L-sit Pull-up":"Подтягивания с прямыми ногами вперёд","Squat":"Приседания"};
/* 28 дней для новичков: исходный список (англ.), отдельно от приложения; день 20: в исходнике «5 push-ups», в приложении 25 */
const BEG=`15 push-ups, 8 pull-ups, 15 chair dips, 20 Russian twists, 45s plank, 15 mountain climbers, 20 squats, 15 leg raises
20 squats, 15 jump lunges, 10 burpees, 20 bicycle crunches, 30s side plank, 20 calf raises, 45s plank, 15 mountain climbers
15 incline push-ups, 8 pull-ups, 20 squats, 15 sit-ups, 12 box jumps, 20 mountain climbers, 15 chair dips, 45s plank
12 burpees, 15 squat jumps, 15 push-ups, 20 leg raises, 20 Russian twists, 12 lunges, 15 dips, 60s plank
18 push-ups, 10 pull-ups, 18 chair dips, 25 Russian twists, 60s plank, 20 mountain climbers, 22 squats, 18 leg raises
22 squats, 18 jump lunges, 12 burpees, 25 bicycle crunches, 45s side plank, 25 calf raises, 60s plank, 20 mountain climbers
18 incline push-ups, 10 pull-ups, 22 squats, 18 sit-ups, 15 box jumps, 25 mountain climbers, 18 chair dips, 60s plank
15 burpees, 18 squat jumps, 18 push-ups, 22 leg raises, 25 Russian twists, 15 lunges, 18 dips, 60s plank
20 push-ups, 12 pull-ups, 20 chair dips, 30 Russian twists, 60s plank, 22 mountain climbers, 25 squats, 20 leg raises
25 squats, 20 jump lunges, 15 burpees, 30 bicycle crunches, 45s side plank, 30 calf raises, 60s plank, 22 mountain climbers
20 incline push-ups, 12 pull-ups, 25 squats, 20 sit-ups, 18 box jumps, 28 mountain climbers, 20 chair dips, 60s plank
18 burpees, 20 squat jumps, 20 push-ups, 25 leg raises, 30 Russian twists, 18 lunges, 20 dips, 60s plank
22 push-ups, 12 pull-ups, 22 chair dips, 35 Russian twists, 60s plank, 25 mountain climbers, 28 squats, 22 leg raises
28 squats, 22 jump lunges, 18 burpees, 35 bicycle crunches, 60s side plank, 35 calf raises, 60s plank, 25 mountain climbers
=4
=1
=9
=2
=9
22 burpees, 25 squat jumps, 25 push-ups, 30 leg raises, 40 Russian twists, 22 lunges, 25 dips, 60s plank
=6
=10
=11
=4
30 push-ups, 15 pull-ups, 30 chair dips, 50 Russian twists, 60s plank, 35 mountain climbers, 35 squats, 30 leg raises
35 squats, 30 jump lunges, 25 burpees, 50 bicycle crunches, 60s side plank, 50 calf raises, 60s plank, 35 mountain climbers
30 incline push-ups, 15 pull-ups, 35 squats, 30 sit-ups, 25 box jumps, 40 mountain climbers, 30 chair dips, 60s plank
28 burpees, 30 squat jumps, 30 push-ups, 35 leg raises, 50 Russian twists, 28 lunges, 30 dips, 60s plank`.split("\n");
const BN={"push-ups":"Отжимания от пола","pull-ups":"Подтягивания","chair dips":"Обратные отжимания","Russian twists":"Русские скручивания","plank":"Планка","mountain climbers":"Скалолаз","squats":"Приседания","leg raises":"Подъёмы ног лёжа","jump lunges":"Выпады со сменой ног в прыжке","burpees":"Бёрпи","bicycle crunches":"Велосипед","side plank":"Боковая планка (на каждую сторону)","calf raises":"Подъёмы на носки","incline push-ups":"Отжимания с руками на возвышении","sit-ups":"Подъёмы корпуса","box jumps":"Прыжки на тумбу","squat jumps":"Приседания с выпрыгиванием","lunges":"Выпады","dips":"Отжимания на брусьях"};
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
 ok("список, выбор уровня, старт",r.n===1&&r.scr==="pp"&&r.title==="Неделя на пределе · челлендж"&&r.chips.length===11&&r.block&&r.start&&r.note&&r.cal===28,r);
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
 // 9. планы по возрасту: состав каждого дня, воскресенье — отдых, 28 дней
 for(const lv in AGE){const [nm,days]=AGE[lv];let bad=[];for(let day=1;day<=28;day++){const dw=(day-1)%7;
   const q=E(`(()=>{const p=w7Plan(${day},{start:"2027-01-04",t:{lvl:${lv}}});return {type:p.type,ex:p.w&&p.w.ex,n:p.w&&p.w.circles,name:p.w&&p.w.name,day:p.day,pd:p.w&&p.w.ppDay}})()`);
   if(dw===6){if(q.type!=="rest"||q.ex)bad.push([day,q]);continue;}
   const want=days[dw].split(", ").map(x=>EN[x]||"?"+x);
   if(q.type!=="train"||JSON.stringify(q.ex.map(x=>x[0]))!==JSON.stringify(want)||q.ex.some(x=>!/^\d/.test(x[1]))||!(q.n>=2&&q.n<=4)||!q.name.includes(nm)||q.pd!==day)bad.push([day,q]);}
  ok("план "+nm+": состав дней совпадает",!bad.length,bad[0]);}
 // 10. у каждого упражнения есть замена, картинки ведут на существующие файлы
 r=E(`[...new Set(Object.values(W7E).flat().map(x=>x[0]))].map(n=>[n,(subCat(n)||{}).k,(MEDIA[n]||{}).p])`);
 ok("замена есть у всех",r.every(x=>x[1]),r.filter(x=>!x[1]));
 const dir=require("path").resolve(__dirname,"..");ok("файлы картинок на месте",r.every(x=>!x[2]||fs.existsSync(dir+"/"+x[2])),r.filter(x=>x[2]&&!fs.existsSync(dir+"/"+x[2])));
 // 11. путь: план по возрасту → круги → замена на всю программу → сохранение; сделанное на уровне остаётся
 r=E(`(()=>{localStorage.clear();const o={};let s=ppGet('week7');s.t.lvl=3;s.start='2027-01-04';while(new Date(s.start)>new Date(localDate()))s.start=addDays(s.start,-7);while(ppToday(s,28)>7)s.start=addDays(s.start,7);s.done={1:{p:100,ts:1}};ppSave('week7',s);
  openPP('week7');el('ppFields').querySelector('[data-v="10"]').click();o.on=[...el('ppFields').querySelectorAll('.on')].map(x=>x.textContent);o.done=JSON.stringify(ppGet('week7').done);
  ppView=2;renderPP();o.note=el('ppDay').textContent.includes('План по возрасту · 50+');el('ppGo').click();o.rows=el('swcMoves').querySelectorAll('.sw-mv').length;o.swaps=el('swcMoves').querySelectorAll('.sw-swap').length;o.c0=SWS.cur.circles;
  [...el('swcOpts').querySelectorAll('button')].find(b=>b.textContent==='3').click();o.c1=SWS.cur.circles;
  subSet(SWS.cur,'Передний вис','Планка','all');openSw(SWS.cur);o.sub=el('swcMoves').textContent.includes('вместо: Передний вис');
  el('swStart').click();for(let i=0;i<3;i++)el('swLap').click();el('swFinish').click();const h=safe.get().slice(-1)[0];o.h=[h.name,h.circles,h.pct,h.unit];o.d=Object.keys(ppGet('week7').done).join();
  openPP('week7');ppView=7;renderPP();o.rest=el('ppDay').textContent.includes('выходной')&&!el('ppGo');o.low=sbInfo('pp').low;return o})()`);
 ok("план по возрасту: весь путь",r.on.join()==="50+"&&r.done==='{"1":{"p":100,"ts":1}}'&&r.note&&r.rows===8&&r.swaps===8&&r.c0===2&&r.c1===3&&r.sub&&r.h.join()==="Неделя на пределе · 50+ · вторник,3,100,круг"&&r.d==="1,2"&&r.rest&&r.low==="",r);
 // 12. 28 дней для новичков: состав и числа; день по номеру при любом старте
 {let bad=[];for(const st of ["2027-01-04","2027-01-07"])for(let day=1;day<=28;day++){const l=BEG[day-1],src=l[0]==="="?BEG[+l.slice(1)-1]:l;
   const want=src.split(", ").map(x=>{const m=x.match(/^(\d+)(s?) (.+)$/);return [BN[m[3]]||"?"+m[3],m[1]+(m[2]?" с":m[3]==="lunges"?" на ногу":"")];});
   const q=E(`(()=>{const p=w7Plan(${day},{start:"${st}",t:{lvl:11}});return {type:p.type,show:p.w.show,circ:p.w.circ.map(x=>x[0]),n:p.w.circles,pd:p.w.ppDay,name:p.w.name,h:p.w.circHead(7)}})()`);
   if(q.type!=="train"||JSON.stringify(q.show)!==JSON.stringify(want)||JSON.stringify(q.circ)!==JSON.stringify(want)||q.n!==8||q.pd!==day||!q.name.endsWith("день "+day)||q.h!=="Упражнение 8 из 8")bad.push([st,day,q.show,want]);}
  ok("для новичков: 28 дней совпадают, старт в пн и чт",!bad.length,bad[0]);}
 r=E(`[...new Set(W7B.flat().map(x=>x[0]))].filter(n=>!subCat(n))`);ok("для новичков: замена есть у всех",!r.length,r);
 // 13. путь: выбор → старт → пропуск дня → тренировка не полностью → отметка → архив
 r=E(`(()=>{localStorage.clear();const o={};ppView=null;openPP('week7');el('ppFields').querySelector('[data-v="11"]').click();el('ppBegin').click();o.on=[...el('ppFields').querySelectorAll('.on')].map(x=>x.textContent).join();o.rows=el('ppDay').querySelectorAll('.sk-rows>div').length;
  const b=el('dSkip');b.click();b.click();o.view=ppView;o.sk=Object.keys(ppGet('week7').sk).join();o.t2=el('ppDay').querySelector('.sk-title').textContent;
  el('ppGo').click();o.name=SWS.cur.name;o.mv=el('swcMoves').querySelectorAll('.sw-mv').length;o.sw=el('swcMoves').querySelectorAll('.sw-swap').length;o.hint=el('swLapHint').textContent;
  subSet(SWS.cur,'Бёрпи','Приседания с выпрыгиванием','all');openSw(SWS.cur);o.sub=el('swcMoves').textContent.includes('вместо: Бёрпи');
  el('swStart').click();for(let i=0;i<6;i++)el('swLap').click();o.cur=el('swCircleNow').textContent;el('swFinish').click();const h=safe.get().slice(-1)[0];o.h=[h.name,h.circles,h.target,h.pct,h.unit].join();o.d=JSON.stringify(Object.entries(ppGet('week7').done).map(([k,v])=>[k,v.p]));
  o.mp=mpList().find(x=>x.k==='pp:week7').s;ppCur='week7';o.low=sbInfo('pp').low;ppArchive('week7');const a=parGet().slice(-1)[0];o.arch=[a.total,a.done,a.avg,ppGet('week7').t.lvl,ppGet('week7').start].join();return o})()`);
 ok("для новичков: весь путь",r.on==="28 дней для новичков"&&r.rows===8&&r.view===2&&r.sk==="1"&&/^Приседания, выпады/.test(r.t2)&&r.name==="Неделя на пределе · новичок · день 2"&&r.mv===8&&r.sw===8&&/каждого упражнения/.test(r.hint)&&r.sub&&/Упражнение 7 из 8.*Планка — 45 с/.test(r.cur)&&r.h==="Неделя на пределе · новичок · день 2,6,8,75,упражнение"&&r.d==='[["2",75]]'&&r.low===""&&r.arch==="28,1,75,11,",r);
 ok("ошибок JS нет",!errs.length,errs.slice(0,3));
 console.log(P+"/"+(P+F));process.exit(F?1:0);})();
