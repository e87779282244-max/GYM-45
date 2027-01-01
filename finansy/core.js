// Расчёты приложения «Финансы». Без экрана и без сети, поэтому проверяются отдельно (test.js).
const Core=(()=>{
// Раздел: id, название, группа. Группы: p личное, w работа, h строительство дома, x вне трат.
const SEC=[['fam','Семья','p'],['food','Продукты','p'],['cafe','Кафе и рестораны','p'],['home','Жильё','p'],['car','Транспорт и авто','p'],['tel','Связь','p'],['kids','Дети и учёба','p'],['med','Здоровье','p'],['sport','Спорт','p'],['sub','Подписки и игры','p'],['shop','Покупки и одежда','p'],['look','Парикмахер','p'],['smoke','Табак и кальян','p'],['trip','Поездки','p'],['people','Переводы людям','p'],['cash','Снятие наличных','p'],['fee','Комиссии и курс','p'],['other','Прочее','p'],['unk','Не распознано','p'],['ads','Реклама и СММ','w'],['serv','Сервисы и обучение','w'],['work','Рабочие расходы','w'],['house','Строительство дома','h'],['credit','Платежи по кредитам','x'],['own','Между своими счетами','x'],['loan','Получен кредит','x'],['in','Пришло на карту','x']].map(a=>({id:a[0],n:a[1],g:a[2]}));
// Общие правила по словам и известным сетям. Личные правила хранятся в данных владельца, не здесь.
const GEN=[['ads',/FACEBK|^FB$|GOOGLE ?\*? ?ADS|TIKTOK ADS|YANDEX\.DIRECT/],['serv',/ZOOM|TILDA|MANYCHAT|HOTMART|YANDEX\.360|CANVA|CHATGPT|OPENAI|ANTHROPIC|ТИПОГРАФ|ПОЛИГРАФ/],['trip',/TRAVEL(?!E)|HOTEL|ГОСТИНИЦ|AIR ASTANA|FLYARYSTAN|AIRALO|DUTY FREE|AIRPORT|BOOKING|MBANK|OPTIMA|BAKAI|DEMIRBANK|KICB|MEGAPAY/],['house',/СТРОИТ|СТРОЙ|КАФЕЛЬ|КЕРАМИК|KURYLYS|ИНСТРУМЕНТ|КРЕПЕЖ|КРЕПЁЖ|САНТЕХН|ЭЛЕКТРОТОВ|ЛЕРУА|LEROY/],['car',/SINOOIL|QAZAQ OIL|АЗС|QAZAQGAZ|МОЙК|ШИНОМ|PETRO|НЕФТ|ГЕЛИОС|ЛУКОЙЛ|ЗАПЧАСТ|ПАРКИНГ|AVTOJOL|YANDEX\.GO|INDRIVE|ТАКСИ|ОНАЙ/],['sub',/APPLE\.COM|XBOX|MICROSOFT|STEAM|PLAYSTATION|NETFLIX|SPOTIFY|KINOPOISK|YANDEX\.PLUS|IVI/],['tel',/BEELINE|TELE2|ACTIV|KCELL|ALTEL|КАЗАХТЕЛЕКОМ/],['home',/АЛСЕКО|КОММУНАЛ|ЕРЦ|КСК|ОСИ |ЭНЕРГОСБЫТ|ВОДОКАНАЛ/],['kids',/ВУЗЫ|ДОП\. ОБР|ШКОЛ|ДЕТСК|ENGLISH|ФУТБОЛ/],['sport',/FITNESS|SPORT|INVICTUS|СПОРТ|ФИТНЕС/],['med',/APTEK|АПТЕК|PHARM|ФАРМ|CLINIC|КЛИНИК|СТОМАТ|INVIVO|МЕДИЦ/],['smoke',/IQOS|КАЛЬЯН|LOUNGE/],['cafe',/КОФЕ|COFFE|КАФЕ|CAFE|РЕСТОРАН|RESTAUR|ШАШЛ|SUSHI|СУШИ|STARBUCKS|PIZZA|ПИЦЦ|BURGER|KFC|DELIVERY|СТОЛОВ|BISTRO|ESPRESSO|БАРБЕКЮ|WOLT|GLOVO/],['food',/MAGNUM|SMALL|SPAR|ПРОДУКТ|МЯС|РЫБ|РЫНОК|МИНИМАРК|МИНИ-МАРК|ФРУКТ|МОЛОЧ|GALMART|ГАСТРОНОМ|СУПЕРМ|FIX PRICE|СВЕТОФОР|АСТЫКЖАН|БАКАЛЕЯ/],['shop',/ISPACE|МЕЧТА|TECHNODOM|ТЕХНОДОМ|SULPAK|ОБУВ|XIAOMI|ТОВАРЫ ДЛЯ ДОМА|KARI|MELOMAN|MARWIN|KASPI\.KZ|ZARA|WAIKIKI/],['look',/BARBER|БАРБЕР|САЛОН|ПАРИКМАХ/]];
const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return 'k'+(4294967296*(2097151&b)+(a>>>0)).toString(36)};
const norm=s=>s.trim().toUpperCase().replace(/\s+/g,' ');
const key=o=>o.k||hash(norm(o.l));
const PERSON=/^\p{L}[\p{L}'’.-]*(?: \p{L}[\p{L}'’.-]*)? \p{Lu}\.$/u;
const KIND=[[/^Покупка/i,'b'],[/^Перевод на/i,'o'],[/^Перевод/i,'x'],[/^Поступление/i,'o'],[/^Пополнение/i,'i'],[/^Зачисление/i,'l'],[/^Снятие/i,'w'],[/^Разное/i,'f']];
const money=s=>Math.round(parseFloat(s.replace(/[^\d,]/g,'').replace(',','.'))*100)/100;
const iso=s=>{const m=s.match(/(\d\d)\.(\d\d)\.(\d\d(?:\d\d)?)/);return (m[3].length==2?'20'+m[3]:m[3])+'-'+m[2]+'-'+m[1]};
// Строки выписки Kaspi Gold в операции. Имена людей сокращаются до инициалов, ИИН и номер счёта не читаются.
function parse(lines){const R={ops:[],bal:[]};
 for(const raw of lines){const l=raw.replace(/\u00a0/g,' ').trim();let m;
  if(!R.from&&(m=l.match(/по Kaspi Gold за период с (\d\d\.\d\d\.\d\d(?:\d\d)?) по (\d\d\.\d\d\.\d\d(?:\d\d)?)/))){R.from=iso(m[1]);R.to=iso(m[2])}
  if(!R.card&&(m=l.match(/\*\s?(\d{4})\b/)))R.card=m[1];
  if(m=l.match(/Доступно на (\d\d\.\d\d\.\d\d(?:\d\d)?):?\s*([+-])?\s*([\d ]+,\d\d)/))R.bal.push([iso(m[1]),money(m[3])*(m[2]=='-'?-1:1)]);
  m=l.match(/^(\d\d\.\d\d\.\d\d(?:\d\d)?)\s+([+-])\s*([\d ]+,\d\d)\s*₸\s+(\S.*)$/);if(!m)continue;
  const p=m[4].split(/\s{2,}/),typ=p[0],det=(p.slice(1).join(' ')||typ).trim(),kd=KIND.find(k=>k[0].test(typ));
  const o={d:iso(m[1]),a:money(m[3])*(m[2]=='-'?-1:1),t:kd?kd[1]:'b',l:det};
  if(o.t=='o'&&/кредит/i.test(det)&&o.a<0)o.t='c';
  if(/^Курсовая разница/i.test(det))o.t='f';
  if(o.t=='x'&&o.a>0)o.t='i';
  if(PERSON.test(det)){o.k=hash(norm(det));o.l=det.split(' ').map(w=>w[0].toUpperCase()+'.').join(' ')}
  else o.l=det.replace(/\d{9,}/g,'…').slice(0,60);
  R.ops.push(o)}
 const open=R.bal.find(b=>b[0]==R.from),close=[...R.bal].reverse().find(b=>b[0]==R.to);R.open=open&&open[1];R.close=close&&close[1];
 R.diff=open&&close?Math.round((R.open+R.ops.reduce((s,o)=>s+o.a,0)-R.close)*100)/100:null;delete R.bal;return R}
// Элементы страницы PDF.js в строки: два пробела там, где на листе большой промежуток.
function toLines(items){const rows=[];for(const it of items){if(!it.str.trim())continue;const x=it.transform[4],y=it.transform[5];let r=rows.find(r=>Math.abs(r.y-y)<2.5);if(!r)rows.push(r={y,c:[]});r.c.push({x,e:x+it.width,s:it.str})}
 return rows.sort((a,b)=>b.y-a.y).map(r=>{let s='',e=null;for(const c of r.c.sort((a,b)=>a.x-b.x)){if(e!=null)s+=c.x-e>7?'  ':c.x-e>.8?' ':'';s+=c.s;e=c.e}return s})}
const KSEC={o:'own',c:'credit',l:'loan',w:'cash',f:'fee',i:'in',x:'people'};
function sec(o,rules){if(o.s)return o.s;if('oclwfi'.includes(o.t))return KSEC[o.t];const r=rules[key(o)];if(r)return r;if(o.t=='x')return'people';const u=norm(o.l);const g=GEN.find(g=>g[1].test(u));return g?g[0]:'unk'}
// Новая выписка заменяет операции своей карты за свой период. Разделы, выставленные вручную, сохраняются.
function merge(old,R){const out={},by={};const inR=o=>o.d>=R.from&&o.d<=R.to&&(!o.c||o.c==R.card);
 for(const m in old)for(const o of old[m].ops||[])if(inR(o)&&o.s){const k=[o.d,o.a,o.l,o.k].join('|');(by[k]=by[k]||[]).push(o.s)}
 const ms=new Set(R.ops.map(o=>o.d.slice(0,7)));for(const m in old)if(m>=R.from.slice(0,7)&&m<=R.to.slice(0,7))ms.add(m);
 for(const m of ms){const keep=((old[m]||{}).ops||[]).filter(o=>!inR(o)),add=R.ops.filter(o=>o.d.slice(0,7)==m).map(o=>{const n={...o,c:R.card},q=by[[o.d,o.a,o.l,o.k].join('|')];if(q&&q.length)n.s=q.shift();return n});
  const dl=dim(m),f=R.from>m+'-01'?R.from:m+'-01',t=R.to<m+'-'+dl?R.to:m+'-'+dl,cov=((old[m]||{}).cov||[]).filter(c=>c.c!=R.card),was=((old[m]||{}).cov||[]).find(c=>c.c==R.card);
  cov.push({c:R.card,f:was&&was.f<f?was.f:f,t:was&&was.t>t?was.t:t});out[m]={ops:keep.concat(add).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0),cov}}
 return out}
const dim=ym=>new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate();
const p2=n=>String(n).padStart(2,'0');
const ymAdd=(ym,k)=>{const n=+ym.slice(0,4)*12+ +ym.slice(5,7)-1+k;return Math.floor(n/12)+'-'+p2(n%12+1)};
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const dayAdd=(d,k)=>new Date(Date.parse(d)+k*864e5).toISOString().slice(0,10);
// Состояние S: main, bills[], debts[], goals[], log[], ops{месяц}, rules{}
const after=(S,at)=>S.log.filter(e=>e.at>(at||0));
// Деньги, отложенные на работу, тратятся первыми на рабочие разделы и не уменьшают личный остаток второй раз.
// Счета: у каждого остаток b на момент at. Запись без счёта относится к первому счёту, запись с удалённым счётом на остатки не влияет.
const accs=S=>S.accs&&S.accs.length?S.accs:S.main.bal!=null?[{id:'main',b:S.main.bal,at:S.main.balAt}]:[];
// Депозиты (k:'dep') это накопления: они не входят в деньги на жизнь. Валюта cur:'USD' пересчитывается по курсу main.usd.
const isDep=a=>a.k=='dep';
function walk(S){let w=0;const A=accs(S),A0=A.find(a=>!isDep(a)),by={},per={},eff={},wk=new Set([...SEC,...(S.main.secs||[])].filter(s=>s.g=='w').map(s=>s.id));A.forEach(a=>{by[a.id]=a;per[a.id]=a.b||0});
 const live=(a,e)=>!!a&&a.b!=null&&e.at>(a.at||0);
 for(const e of [...S.log].sort((x,y)=>x.at-y.at)){if(e.t=='zero')continue;if(e.t=='move'){if(live(by[e.acc],e))per[e.acc]-=e.a;if(live(by[e.to],e))per[e.to]+=e.a2??e.a;continue}
  if(e.t=='save'&&live(by[e.to],e))per[e.to]+=e.a;const ac=e.acc?by[e.acc]:A0;if(!live(ac,e))continue;if(e.t=='inc'){per[ac.id]+=e.a;continue}if(e.t=='save'&&e.ref=='work')w+=e.a;let a=e.a;if(e.t=='spend'&&wk.has(e.s)){const u=Math.min(w,a);w-=u;a-=u}eff[e.id]=a;per[ac.id]-=a}
 return{b:A.filter(a=>!isDep(a)).reduce((x,a)=>x+per[a.id],0),w,eff,per}}
const deps=S=>{const W=accs(S).some(isDep)?walk(S):null;return W?S.accs.filter(a=>isDep(a)&&a.b!=null).map(a=>({...a,now:W.per[a.id],kzt:a.cur=='USD'?W.per[a.id]*(S.main.usd||0):W.per[a.id]})):[]};
const known=S=>accs(S).some(a=>!isDep(a)&&a.b!=null);
const bal=S=>walk(S).b;
function debtNow(S,d){let b=d.b;for(const e of after(S,d.at).filter(e=>e.t=='pay'&&e.ref==d.id).sort((x,y)=>x.at-y.at))b=Math.max(0,b-(e.x?e.a:Math.max(0,e.a-b*(d.r||0)/1200)));return b}
// Если к цели привязан депозит с известной суммой, накоплено столько, сколько на нём лежит
const pot=(S,ref,base,at)=>{const L=deps(S).filter(a=>a.g==ref);return L.length?L.reduce((s,a)=>s+a.kzt,0)+after(S,Math.max(...L.map(a=>a.at||0))).filter(e=>e.t=='save'&&e.ref==ref&&!e.to).reduce((s,e)=>s+e.a,0):after(S,at).filter(e=>e.t=='save'&&e.ref==ref).reduce((s,e)=>s+e.a,base||0)};
const cush=S=>pot(S,'cush',S.main.cush,S.main.cushAt);
const debts=S=>S.debts.map(d=>({...d,now:debtNow(S,d)}));
const month=S=>S.bills.reduce((s,b)=>s+b.a,0)+debts(S).filter(d=>d.now>0).reduce((s,d)=>s+(d.m||0),0);
function due(S,from,until){const paid=new Set(S.log.filter(e=>e.t=='pay'&&e.p).map(e=>e.ref+':'+e.p)),out=[];const lo=dayAdd(from,-31);
 for(const it of [...S.bills,...debts(S).filter(d=>d.now>0&&d.m>0).map(d=>({...d,a:Math.min(d.m,Math.ceil(d.now*(1+(d.r||0)/1200))),debt:1}))]){
  for(let ym=lo.slice(0,7);ym<=until.slice(0,7);ym=ymAdd(ym,1)){const d=ym+'-'+p2(Math.min(it.day||1,dim(ym)));if(d<lo||d<(it.since||'')||d>=until||paid.has(it.id+':'+ym))continue;out.push({it,d,p:ym,late:d<from})}}
 return out.sort((a,b)=>a.d<b.d?-1:1)}
const round=n=>{const k=Math.abs(n)>=20000?100:10;return Math.floor(n/k)*k};
function today(S,now){const n=S.main.next;if(!known(S)||!n||n<=now)return null;
 const need=due(S,now,n).reduce((s,x)=>s+x.it.a,0),W=walk(S),B=W.b,spent=S.log.filter(e=>e.t=='spend'&&e.d==now&&W.eff[e.id]!=null).reduce((s,e)=>s+W.eff[e.id],0),dn=days(now,n),free=B-need;
 const all=round(Math.max(0,free+spent)/dn);return{B,need,free,spent,dn,all,left:all-spent,tom:dn>1?round(Math.max(0,free)/(dn-1)):null}}
const order=(S,o)=>debts(S).filter(d=>d.now>0).sort((a,b)=>(b.od?1:0)-(a.od?1:0)||((b.r||0)>=100?1:0)-((a.r||0)>=100?1:0)||(o=='rate'?(b.r||0)-(a.r||0)||a.now-b.now:a.now-b.now));
// Раскладка дохода. net: сколько пришло, work: сколько из них на работу, next: дата следующего дохода.
function plan(S,net0,work,next,now){const M=month(S),base=S.main.base||0,net=Math.max(0,net0-work),B=bal(S),need=due(S,now,next).reduce((s,x)=>s+x.it.a,0),rest=B+net-need,L=[];
 if(rest<0)return{lack:-rest,need,B,net,L,living:0,dn:days(now,next)};
 const reg=base?Math.min(net,base):net,self=Math.min(rest,Math.round(reg*(S.main.pct??10)/100)),big=Math.min(rest-self,Math.max(0,net-reg)),joy=Math.round(big*.1);let q=self+big-joy;const amt0=q;
 const c=cush(S),put=(ref,n,want,x)=>{const a=Math.min(q,Math.max(0,Math.round(want)));if(a>0){const same=L.find(l=>l.ref==ref);if(same)same.a+=a;else L.push({ref,n,a,...x});q-=a}return a};
 const c1=put('cush','Запас на месяц',M-c,{});for(const d of order(S,S.main.order||'small'))put(d.id,d.n,d.now-Math.min(d.m||0,d.now),{debt:1});
 if(M)put('cush','Подушка на 5 месяцев',5*M-c-c1,{});for(const g of S.goals)if(g.a>0)put(g.id,g.n,g.a-pot(S,g.id,g.s,g.at),{});
 return{lack:0,need,B,net,L,put:amt0-q,joy,big,living:rest-(amt0-q),dn:days(now,next)}}
// Прогноз по месяцам: запас, долги по порядку, подушка, цели.
function sim(S,o,extra){const M=month(S),D=order(S,o).map(d=>({id:d.id,b:d.now,r:d.r||0,m:d.m||0})),mins=D.reduce((s,d)=>s+d.m,0),G=S.goals.filter(g=>g.a>0).map(g=>({id:g.id,l:Math.max(0,g.a-pot(S,g.id,g.s,g.at))}));
 let c=cush(S);const R={int:0,done:{},goal:{}};if(!D.length)R.free=0;
 for(let k=0;k<360;k++){let left=extra,pool=mins;if(c<M){const x=Math.min(left,M-c);c+=x;left-=x}if(c>=M&&R.res==null)R.res=k;
  for(const d of D)if(d.b>0){const i=d.b*d.r/1200;d.b+=i;R.int+=i;const p=Math.min(d.m,d.b);d.b-=p;pool-=p}left+=pool;
  for(const d of D)if(d.b>0&&left>0){const p=Math.min(left,d.b);d.b-=p;left-=p}
  for(const d of D)if(d.b<.5&&R.done[d.id]==null){d.b=0;R.done[d.id]=k}
  if(D.every(d=>d.b==0)){if(R.free==null)R.free=k;const p=Math.min(left,Math.max(0,5*M-c));c+=p;left-=p;if(c>=5*M&&R.cu==null)R.cu=k;
   for(const g of G){const x=Math.min(left,g.l);g.l-=x;left-=x;if(g.l<.5&&R.goal[g.id]==null)R.goal[g.id]=k}
   if(R.cu!=null&&G.every(g=>g.l<.5)){R.all=k;break}}}
 return R}
// Итоги периода: по выписке, а где её нет, по записям из приложения. Наличные считаются всегда.
function report(S,per){const ms=Object.keys(S.ops).filter(m=>m.startsWith(per)).sort(),T={},I=[];
 for(const m of ms)for(const o of S.ops[m].ops||[]){const s=sec(o,S.rules);T[s]=(T[s]||0)-o.a;I.push({s,a:-o.a,l:o.l,k:key(o),d:o.d,t:o.t})}
 const ac=e=>(S.accs||[]).find(a=>a.id==e.acc);
 // запись из приложения не считается второй раз, если её счёт уже есть в выписке за этот день
 const cov=e=>{const x=S.ops[e.d.slice(0,7)],a=ac(e);return x&&(x.cov||[]).some(c=>e.d>=c.f&&e.d<=c.t&&(!a||a.c==c.c))};let cs=0;
 for(const e of S.log)if((e.t=='spend'||e.t=='pay')&&e.d.startsWith(per)&&(e.c||!cov(e))){const b=e.t=='pay'&&S.bills.find(b=>b.id==e.ref),s=e.t=='pay'?(b?b.s||'other':'credit'):e.s||'unk';if(!e.a)continue;T[s]=(T[s]||0)+e.a;I.push({s,a:e.a,l:e.n||(b?b.n:'Запись в приложении'),k:'log:'+e.id,d:e.d,t:'log'});if(e.c)cs+=e.a}
 if(cs&&T.cash>0)T.cash=Math.max(0,T.cash-cs);return{T,I,has:I.length>0}}
return{SEC,GEN,accs,walk,known,isDep,deps,hash,norm,key,parse,toLines,sec,merge,dim,ymAdd,days,dayAdd,p2,bal,debtNow,debts,pot,cush,month,due,today,order,plan,sim,report,round}})();
if(typeof module!='undefined')module.exports=Core;
