# «Shadowmourne» (бывш. «Три круга ада»): 12 тренировок по кругу, контрольные цифры, отдельная память весов режимов, прогрессия, брусья/подтягивания, замены, черновик.
# Запуск: python3 tests/opwave_check.py index.html [папка_скриншотов]
import asyncio,sys,os,shutil,tempfile,http.server,threading,functools
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);O=sys.argv[2] if len(sys.argv)>2 else None;tmp=tempfile.mkdtemp();shutil.copy(H,tmp+'/index.html');os.symlink(os.path.dirname(H)+'/media',tmp+'/media')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
# одна тренировка: запустить следующую по порядку, отметить всё, подставить вес, сохранить
RUN="""([w,fail])=>{const p=OW_PROG,n=auPlanNext(p);auPlanStart(p,n);el('dayStart').click();
 const name=current.program.name,start=current.sets.map(s=>s.map(x=>x.w)),why=Object.assign({},current.why||{});
 current.sets.forEach((se,i)=>se.filter(s=>!s.warm).forEach((s,j)=>{s.done=true;s.r=fail&&j===0?current.program.ex[i][2]-2:current.program.ex[i][2];if(w!=null&&!(s.w>0))s.w=w;}));
 current.rirEx={};finishWorkout();el('coolModal').hidden=true;el('gvtModal').hidden=true;return {name,start,why};}"""
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate
    URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html'
    async def load():
      await pg.wait_for_timeout(500);await E("el('login').style.display='none'")
    await pg.goto(URL);await load()
    ok('12 тренировок, порядок групп и режимов',await E("OW_DAYS.length===12&&OW_DAYS.every((d,i)=>d.name.includes(['Грудь','Ноги','Спина','Руки и плечи'][i%4])&&d.name.endsWith(['LIGHT','MEDIUM','HEAVY'][Math.floor(i/4)]))"))
    got=await E("[0,4,8].map(k=>{const D=OW_DAYS.slice(k,k+4).flatMap(d=>d.ex);return [D.reduce((a,e)=>a+e[1],0),D.reduce((a,e)=>a+((OW_LT.find(x=>x[3]===e[7]&&/ · LIGHT$/.test(e[0]))||[])[2]||(e[7]===OW_PYR_TX?OW_PYR:Array(e[1]).fill(e[2]))).reduce((x,y)=>x+y),0)]})")
    ok('рабочие подходы 64/73/56, повторы 790/782/486 (с прессом)',got==[[64,790],[73,782],[56,486]],got)
    ok('каждая тренировка кончается прессом 3×15',await E("OW_DAYS.every(d=>{const e=d.ex[d.ex.length-1];return /^(Подъём ног в висе|Скручивания) · /.test(e[0])&&e[1]===3&&e[2]===15&&e[6]===60})"))
    ok('грудь: жим гантелей лёжа; тяжёлые жим 3×8, махи 3×10',await E("OW_DAYS[8].ex[1][0].startsWith('Жим гантелей лёжа')&&OW_DAYS[8].ex[1][2]===8&&OW_DAYS[11].ex[1][2]===10"))
    ok('18 упражнений, отдых 90/120/180 (пресс 60)',await E("new Set(OW_DAYS.flatMap(d=>d.ex.map(e=>wsubBase(e[0])))).size===18&&OW_DAYS.every((d,i)=>d.ex.slice(0,-1).every(e=>e[6]===10||/^Лесенка /.test(e[7]||'')||e[6]===[90,120,180][Math.floor(i/4)]))"))
    no=await E("OW_DAYS.flatMap(d=>d.ex.map(e=>e[0])).filter(n=>!MEDIA[n])");ok('анимации у всех упражнений',not no,no)
    await E("show('body')");await E("authOpen(OW_PROG)");await pg.wait_for_timeout(200)
    if O:await pg.screenshot(path=O+'/ow_prog.png')
    await E("document.querySelector('#owCard .au-start').click()")
    names=[]
    for i in range(13):
      r=await E(RUN,[20+10*(i//4),False]);names.append(r['name'])
    ok('12 тренировок по порядку, 13-я — новый цикл',names[:12]==await E("OW_DAYS.map(d=>d.name)") and names[12]==names[0],names[12])
    ok('счётчик: цикл 2, позиция 13',await E("auPos(OW_PROG)===13"))
    W=await E("['LIGHT','MEDIUM','HEAVY'].map(k=>{const r=lastResult('Приседания со штангой · '+k);return r.sets[0].w})")
    ok('веса режимов независимы, вырос только LIGHT после 13-й (другой день — ноги не тронуты)',W==[20,30,40],W)
    r=await E(RUN,[None,False])   # 14: ноги LIGHT, цикл 2
    ok('успех → +шаг в том же режиме (присед 20 → выше), вес MEDIUM/HEAVY не подставлен',r['start'][1][0]==25,[r['start'],r['why']])
    for i in range(3):await E(RUN,[None,False])
    r=await E(RUN,[None,True])    # 18: ноги MEDIUM, недобор
    ok('MEDIUM берёт свой прошлый вес',r['start'][1][0]==35,r['start'])
    for i in range(11):await E(RUN,[None,False])
    r=await E(RUN,[None,False])   # 30: ноги MEDIUM после недобора
    ok('после недобора вес тот же',r['start'][1][0]==35,r['start'])
    h=await E("lastResult('Подтягивания · LIGHT')")
    ok('лёгкие лесенки: подтягивания 2→10→2 и брусья 2→10→2, только свой вес, даже после записей с весом',await E("[2,0].every(d=>{const e=OW_DAYS[d].ex[0],r=prSug(e,{au:{id:'opwave'},sec:'body'},{au:'opwave',sets:[{r:20,w:10},{r:18,w:10}]});return r.w.length===e[1]&&r.w.every(w=>w===0)&&r.r.join()==='2,4,6,8,10,8,6,4,2'&&planOf(e,{au:{id:'opwave'},sec:'body',ex:OW_DAYS[d].ex}).reps==='2→10→2'})"))
    s=await E("prSug(OW_DAYS[10].ex[0],{au:{id:'opwave'},sec:'body'},{au:'opwave',sets:[{r:6,w:10},{r:6,w:10},{r:6,w:10},{r:6,w:10}]})")
    ok('HEAVY с отягощением: 10 → 12,5',s and s['w'][0]==12.5,s)
    await E("el('login').style.display='none';authOpen(OW_PROG)");await pg.wait_for_timeout(200)
    ok('история весов на экране программы',await E("/LIGHT/.test(el('owHist').innerText)&&/HEAVY/.test(el('owHist').innerText)"))
    if O:await pg.screenshot(path=O+'/ow_hist.png',full_page=True)
    k=await E("(()=>{const L=anKeyLifts(anRecs()).find(x=>x.t==='Присед');return L&&L.n})()")
    ok('ключевое движение «Присед»: только HEAVY, лёгкие дни не тянут график вниз',k=='Приседания со штангой · HEAVY',k)
    # первое упражнение считается от тяжёлого дня: 85 / 70 / 60 % от 1ПМ
    PL="(k)=>{const d=OW_DAYS[k],p={au:{id:'opwave'},sec:'body',ex:d.ex,name:d.name};const r=prSug(d.ex[0],p,lastResult(d.ex[0][0]));return r&&r.w&&r.w[0]}"
    H=lambda n,w,r:"{au:{id:'opwave',w:0},name:'x',date:'2026-12-01',log:{'%s':[%s]}}"%(n,','.join(['{w:%s,r:%d,done:true}'%(w,r)]*3))
    await E("safe.set([%s])"%H('Приседания со штангой · HEAVY',85,2))
    w=[await E(PL,k) for k in (1,5,9)];ok('недобор в тяжёлый: 85 → лёгкий 60, средний 70',w[:2]==[60,70],w)
    await E("safe.set([%s])"%H('Приседания со штангой · HEAVY',85,3))
    w=[await E(PL,k) for k in (1,5)];ok('все 3×3 по 85 → лёгкий и средний от взятых 85 (1ПМ 100): 60/70',w==[60,70],w)
    await E("safe.set([]);rmRegSet({'Приседания со штангой':100})")
    w=[await E(PL,k) for k in (1,5,9)];ok('без тяжёлого дня — от 1ПМ из «Рабочих весов»: 60/70/85',w==[60,70,85],w)
    await E("rmRegSet({});safe.set([%s])"%H('Подтягивания · HEAVY',0,3))
    w=[await E(PL,k) for k in (2,6)];ok('подтягивания без отягощения: лёгкий и средний своим весом',not any(w),w)
    ok('вспомогательные не трогаем',await E("(()=>{const d=OW_DAYS[5];safe.set([]);return prSug(d.ex[1],{au:{id:'opwave'},sec:'body',ex:d.ex},{au:'opwave',sets:[{r:10,w:40},{r:10,w:40},{r:10,w:40},{r:10,w:40}]}).w[0]===45})()"))
    await E("safe.set([])")
    # проходка раз в 12 недель
    await E("safe.set([{au:{id:'opwave',w:0},name:'x',date:localDate(new Date(Date.now()-90*864e5)),log:{}}].concat(Array.from({length:8},(_,i)=>({au:{id:'opwave',w:0},name:'y',date:'2026-12-01',log:i?{}:{'Приседания со штангой · HEAVY':[{w:85,r:3,done:true},{w:85,r:3,done:true},{w:85,r:3,done:true}]}}))));const v=auSt();v.act=v.act||{};v.act.opwave={start:'2026-09-01',base:0};auSave(v);el('gvtModal').hidden=true;current=null;clearDraft();show('body');authOpen(OW_PROG)")
    ok('12 недель прошло, следующий тяжёлый — совет и кнопка проходки',await E("!!el('owTest')&&el('owTest').innerText.includes('пора на проходку')"),await E("auPos(OW_PROG)%12"))
    await E("owTestStart('Приседания со штангой')")
    w=await E("current.sets[0].map(s=>s.w)");ok('проходка: 50/65/80 % разминка, одиночные 90/97,5/102,5 %',w==[50,65,80,90,97.5,102.5],w)
    await E("current.sets[0].forEach(s=>s.done=true);finishWorkout()");await pg.wait_for_timeout(200)
    ok('лучший вес записан в 1ПМ',await E("rmReg()['Приседания со штангой']===102.5&&rmMeta()['Приседания со штангой'].src==='Проходка'"))
    w=[await E(PL,k) for k in (1,5,9)];ok('после проходки веса 60/70/85 % от нового 1ПМ',w==[62.5,72.5,87.5],w)
    ok('в очередь «Shadowmourne» проходка не входит, совет по приседу убран',await E("auPos(OW_PROG)===9&&!owTestDue(OW_PROG,9)"),await E("auPos(OW_PROG)"))
    await E("el('coolModal').hidden=true;el('gvtModal').hidden=true;safe.set([]);rmRegSet({});current=null;clearDraft();restStop()")
    bad=await E("(()=>{const bad=[];OW_DAYS.forEach(d=>d.ex.forEach(e=>{const L=wsubAlts(e[0]),q=L.map(a=>a.eq),b=wsubBase(e[0]);const free=q.some(x=>/штанга|гантели|гиря|блин/.test(x)),mach=q.some(x=>/тренажёр|блок/.test(x)),own=q.includes('свой вес');if(L.length<6||!free||!mach||(!own&&!/Махи/.test(b))||L.some(a=>a.n===b||b+' сидя'===a.n))bad.push(e[0]+': '+q.join(','))}));return bad.slice(0,4)})()")
    ok('замены у всех: ≥6, свободный вес + тренажёр/блок + свой вес',not bad,bad)
    await E("el('coolModal').hidden=true;el('gvtModal').hidden=true;current=null;clearDraft();startWorkout({name:OW_DAYS[0].name,focus:'т',sec:'body',ex:OW_DAYS[0].ex,au:{id:'opwave',w:0}},false);el('dayStart').click()")
    n=0
    for i in range(3):
      await E(f"goEx({i})");n+=await E("!!document.querySelector('#exList .wk-swap')")
    ok('кнопка «⇄ Заменить» у каждого упражнения',n==3,n);await E("current=null;clearDraft();restStop()")
    ok('задние дельты в дне плеч 15/12/10; сгибание ног и тяга в тяжёлый 3×8',await E("[3,7,11].map(k=>OW_DAYS[k].ex.find(e=>e[0].startsWith('Махи гантелями в наклоне'))[2]).join()==='15,12,10'&&OW_DAYS[9].ex[1][2]===8&&OW_DAYS[10].ex[1][2]===8&&OW_DAYS[5].ex[1][2]===10"))
    ok('средний: разводка, разгибания ног, тяга гантели',await E("['Разведение гантелей лёжа','Разгибания ног в тренажёре','Тяга гантели одной рукой'].every((n,g)=>OW_DAYS[4+g].ex.some(e=>e[0]===n+' · MEDIUM')&&(g===1||g===2||!OW_DAYS[g].ex.concat(OW_DAYS[8+g].ex).some(e=>e[0].startsWith(n+' ·'))))"))
    ok('выпады первыми в замене разгибаний',await E("wsubAlts('Разгибания ног в тренажёре · MEDIUM')[0].n==='Выпады с гантелями'"))
    ok('сгибание ног: в среднем 4 подхода, в лёгком и тяжёлом 3',await E("JSON.stringify([1,5,9].map(i=>OW_DAYS[i].ex.find(e=>/^Сгибание ног/.test(e[0]))[1]))==='[3,4,3]'"))
    ok('махи в стороны: средний 4×12',await E("(()=>{const e=OW_DAYS[7].ex.find(e=>/^Махи гантелями в стороны/.test(e[0]));return e[1]===4&&e[2]===12})()"))
    ok('гиперэкстензия 3×12 после сгибаний, средний и тяжёлый; в замене нет тяг',await E("(()=>{const E=OW_DAYS[5].ex,i=E.findIndex(e=>e[0]==='Гиперэкстензия · MEDIUM');return /^Сгибание ног/.test(E[i-1][0])&&E[i][1]===3&&E[i][2]===12&&OW_DAYS.filter(d=>d.ex.some(e=>/^Гиперэкст/.test(e[0]))).length===2&&!wsubAlts(E[i][0]).some(a=>/тяга/i.test(a.n))&&wsubAlts(E[i][0]).length>=2})()"))
    ok('ноги: разгибания 3 подхода в лёгком, среднем и тяжёлом',await E("[1,5,9].every(i=>OW_DAYS[i].ex.filter(e=>/^Разгибания ног/.test(e[0])&&e[1]===3).length===1)&&OW_DAYS[9].ex.some(e=>e[0]==='Гиперэкстензия · HEAVY'&&e[1]===3)"))
    ok('HEAVY: запас везде 1–2, жим гантелей сидя 3×5, тяга гантели 3×8 в тяжёлой спине с заменами',await E("(()=>{const H=OW_DAYS.slice(8),x=H[3].ex[0],y=H[2].ex.find(e=>e[0]==='Тяга гантели одной рукой · HEAVY');return OW_M[2].rir==='1–2'&&!/0–1/.test(JSON.stringify(H.map(d=>d.ex)))&&x[1]===3&&x[2]===5&&y&&y[1]===3&&y[2]===8&&H[2].ex.indexOf(y)===H[2].ex.length-2&&wsubAlts(y[0]).length>=5})()"))
    hint=await E("(()=>{const e=OW_DAYS[9].ex.find(x=>/^Сгибание ног/.test(x[0])),mk=(r)=>({au:{id:'opwave',w:0},name:'t',date:'2026-01-0'+r[0],log:{[e[0]]:[{w:30,r:r[1],done:true},{w:30,r:r[1],done:true},{w:30,r:r[1],done:true}]}});const pr={au:{id:'opwave'},sec:'body',ex:OW_DAYS[9].ex},q=a=>{safe.set(a);return prSug(e,pr,{au:'opwave',sets:[{r:6,w:30}]}).why};return [q([mk([1,8])]),q([mk([1,6]),mk([2,6])]),q([mk([1,8]),mk([2,6])]),q([mk([1,6]),mk([2,6])])].map(w=>/снизить вес на 5–10/.test(w))})()")
    await E("safe.set([])")
    ok('совет «снизить вес 5–10 %» только после двух неудач подряд',hint==[False,True,False,True],hint)
    ok('верх груди 3×12 только в среднем, в замене кроссовер снизу вверх первым',await E("(()=>{const e=OW_DAYS[4].ex.find(e=>e[0]===OW_UPPER+' · MEDIUM');return e&&e[1]===3&&e[2]===12&&OW_DAYS.filter(d=>d.ex.some(x=>x[0].startsWith(OW_UPPER))).length===1&&wsubAlts(e[0])[0].n==='Сведение рук на нижних блоках снизу вверх'})()"))
    await E("el('coolModal').hidden=true;el('gvtModal').hidden=true;current=null;clearDraft();startWorkout({name:OW_DAYS[7].name,focus:'т',sec:'body',ex:OW_DAYS[7].ex,au:{id:'opwave',w:0}},false);el('dayStart').click()")
    k=await E("current.program.ex.findIndex(e=>e[0].startsWith('Подъём EZ'))");await E(f"goEx({k})")
    await E("document.querySelector('#exList .chk').click()");await pg.wait_for_timeout(700)
    ok('суперсет: после бицепса сразу узкий жим без отдыха',await E(f"current.idx==={k}+1&&el('wkRest').hidden"),await E("current.idx"))
    await E("document.querySelector('#exList .chk').click()");await pg.wait_for_timeout(300)
    ok('после пары отдых 120 с',await E("!el('wkRest').hidden&&restTotal===120"),await E("restTotal"))
    await E(f"restStop();restAfter=null;goEx({k});wsubDo({k},'Подъём штанги на бицепс','once')")
    ok('замена не разрывает суперсет',await E(f"!!wkGroup({k})"));await E("current=null;clearDraft();restStop()")
    for k,nm in ((10,'подтягивания'),(8,'брусья')):
      await E(f"el('coolModal').hidden=true;el('gvtModal').hidden=true;safe.set([]);current=null;clearDraft();startWorkout({{name:OW_DAYS[{k}].name,focus:'т',sec:'body',ex:OW_DAYS[{k}].ex,au:{{id:'opwave',w:0}}}},false);el('dayStart').click()")
      await pg.locator('#exList input[data-s="6"][data-f="w"]').fill('20')
      w=await E("current.sets[0].map(s=>s.w)");ok(f'лесенка с отягощением +20, {nm}: 0/5/10/12,5/15/17,5 + 3×20',w==[0,5,10,12.5,15,17.5,20,20,20],w)
    await E("current=null;clearDraft();restStop()")
    ST="el('coolModal').hidden=true;el('gvtModal').hidden=true;current=null;clearDraft();startWorkout({name:OW_DAYS[6].name,focus:'т',sec:'body',ex:OW_DAYS[6].ex,au:{id:'opwave',w:0}},false);el('dayStart').click()"
    GET="[current.sets[0].map(s=>s.r),current.sets[0].map(s=>s.w)]";UP=[2,4,6,8,10,8,6,4,2]
    await E("safe.set([])");await E(ST);g=await E(GET);ok('средние подтягивания: 2-4-6-8-10-8-6-4-2 своим весом',g==[UP,[0]*9],g)
    await E("current.sets[0].forEach(s=>s.done=true);finishWorkout()");await pg.wait_for_timeout(200);await E(ST);g=await E(GET);ok('пройдена вся → +2,5 кг',g==[UP,[2.5]*9],g)
    await E("current.sets[0].forEach((s,j)=>{s.done=true;if(j===4)s.r=8});finishWorkout()");await pg.wait_for_timeout(200);await E(ST);g=await E(GET);ok('не дошёл до 10 → вес тот же',g==[UP,[2.5]*9],g)
    await E("current=null;clearDraft();restStop();safe.set([])")
    # лесенка тяжёлого дня
    await E("el('coolModal').hidden=true;el('gvtModal').hidden=true;safe.set([]);current=null;clearDraft();startWorkout({name:OW_DAYS[9].name,focus:'т',sec:'body',ex:OW_DAYS[9].ex,au:{id:'opwave',w:0}},false);el('dayStart').click()")
    g=await E("[current.sets[0].map(s=>s.r),current.sets[0].filter(s=>s.warm).length,current.sets[1].length]")
    ok('тяжёлые ноги: 10-8-6-5-4-3 + 3×3, вспомогательное 3×6',g==[[10,8,6,5,4,3,3,3,3],6,3],g)
    await pg.locator('#exList input[data-s="6"][data-f="w"]').fill('100')
    w=await E("current.sets[0].map(s=>s.w)");ok('вес задаётся в рабочем — подводящие 40…90 %',w==[40,50,60,70,80,90,100,100,100],w)
    await pg.locator('#exList input[data-s="1"][data-f="w"]').fill('55');await pg.locator('#exList input[data-s="6"][data-f="w"]').fill('110')
    w=await E("current.sets[0].map(s=>s.w)");ok('исправленный вручную подводящий не перезаписывается',w[1]==55 and w[0]==42.5 and w[5]==97.5,w)
    if O:await pg.screenshot(path=O+'/ow_lad.png')
    await E("document.querySelector('#exList .chk[data-s=\"0\"]').click()");ok('отдых на подводящем 90 с',await E("restTotal===90"),await E("restTotal"))
    await E("document.querySelector('#exList .chk[data-s=\"6\"]').click()");ok('отдых на рабочем 180 с',await E("restTotal===180"),await E("restTotal"))
    await E("restStop();current.sets[0].forEach(s=>s.done=true);finishWorkout()");await pg.wait_for_timeout(200)
    r=await E("lastResult('Приседания со штангой · HEAVY').sets");ok('в историю и прогрессию идут только 3×3',[x['r'] for x in r]==[3,3,3] and r[0]['w']==110,r)
    await E("el('coolModal').hidden=true;startWorkout({name:OW_DAYS[9].name,focus:'т',sec:'body',ex:OW_DAYS[9].ex,au:{id:'opwave',w:0}},false);el('dayStart').click()")
    w=await E("current.sets[0].map(s=>s.w)");ok('все 3×3 сделаны → +2,5, лесенка пересчитана',w[6]==112.5 and w[5]==100,w)
    await E("current=null;clearDraft();restStop()")
    # калькулятор отдыха: 24 / 48 / 72 ч от последней тренировки, два дня подряд можно
    for k,(mode,h) in enumerate([('LIGHT',24),('MEDIUM',48),('HEAVY',72)]):
      t=await E(f"(()=>{{safe.set([{{au:{{id:'opwave',w:0}},name:OW_DAYS[{k*4}].name,date:localDate(),st:new Date().toISOString(),dur:0,log:{{}}}}]);authOpen(OW_PROG);return el('owCard').innerText}})()")
      ok(f'отдых после {mode}: {h} ч',f'{h} ч' in t and f'осталось {h} ч' in t,t.split(chr(10))[-3:])
    await E("safe.set([{au:{id:'opwave',w:0},name:OW_DAYS[0].name,date:'2026-01-01',st:'2026-01-01T05:00:00Z',dur:600,log:{}}]);authOpen(OW_PROG)")
    ok('отдых прошёл — так и сказано',await E("el('owCard').innerText.includes('Время вышло')"))
    await E("el('gvtModal').hidden=true;current=null;clearDraft();auPlanStart(OW_PROG,auPlanNext(OW_PROG))")
    ok('следующую тренировку можно начать в любой момент',await E("!!dayView&&dayView.p.name===OW_DAYS[1].name"))
    await E("safe.set([])")
    # черновик, двойное «Завершить», перезагрузка
    n0=await E("safe.get().length");await E("auPlanStart(OW_PROG,auPlanNext(OW_PROG));el('dayStart').click();current.sets[0][0].done=true;saveDraft()");nm=await E("current.program.name")
    if O:await pg.screenshot(path=O+'/ow_work.png')
    await pg.reload();await load()
    ok('после перезагрузки: позиция та же, черновик на месте',await E(f"safe.get().length==={n0}&&!!current&&current.program.name==={nm!r}&&current.sets[0][0].done"),await E("current&&current.program.name"))
    await E("finishWorkout();finishWorkout()")
    ok('двойное «Завершить» — одна запись',await E(f"safe.get().length==={n0}+1"))
    # замены
    alt=await E("wsubAlts('Приседания со штангой · LIGHT').map(a=>a.n)");ok('в замене приседа есть выпады',alt[0]=='Выпады со штангой',alt[:3])
    await E("el('coolModal').hidden=true;startWorkout({name:OW_DAYS[1].name,focus:'т',sec:'body',ex:OW_DAYS[1].ex,au:{id:'opwave',w:0}},false);el('dayStart').click();wsubDo(0,'Выпады со штангой','once')")
    ok('замена сохраняет режим и анимацию',await E("current.program.ex[0][0]==='Выпады со штангой · LIGHT'&&!!MEDIA[current.program.ex[0][0]]"),await E("current.program.ex[0][0]"))
    ok('без ошибок JS',not errs,errs[:3]);await b.close()
asyncio.run(m());print(f'{sum(R)}/{len(R)}'+(' PASS' if all(R) else ''))
