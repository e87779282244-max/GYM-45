# «Девятый вал»: волны по фазам, порядок тренировок, неделя отдыха перед фазой 3, пары с отдыхом, веса под связку повторов.
# Запуск: python3 tests/wave9_check.py index.html [папка_скриншотов]
import asyncio,sys,os,shutil,tempfile,http.server,threading,functools
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);O=sys.argv[2] if len(sys.argv)>2 else None;tmp=tempfile.mkdtemp();shutil.copy(H,tmp+'/index.html');os.symlink(os.path.dirname(H)+'/media',tmp+'/media')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate
    await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');await pg.wait_for_timeout(500);await E("el('login').style.display='none'")
    await E("window.W=AUTH.find(p=>p.id==='wave9')")
    ok('программа есть, 66 тренировок',await E("!!W&&auTotal(W)===66"),await E("W&&auTotal(W)"))
    scheme="(t,d,n)=>{const e=W.weeks[t].days[d].ex.find(e=>e[0].startsWith(n));return e[1]+'x'+e[2]}"
    got=await E(f"(()=>{{const f={scheme};return [f(0,0,'Жим гантелей'),f(1,0,'Жим гантелей'),f(2,0,'Жим гантелей'),f(0,1,'Приседания'),f(1,1,'Приседания'),f(2,1,'Приседания'),f(3,0,'Жим штанги лёжа'),f(4,0,'Жим штанги лёжа'),f(5,1,'Румынская'),f(6,2,'Подтягивания'),f(7,0,'Подтягивания'),f(8,1,'Приседания')]}})()")
    ok('подходы и повторы по неделям как в статье',got==['5x5','3x15','4x10','4x10','5x5','3x15','6x3','2x25','2x25','5x6','6x4','6x4'],got)
    ok('у всех упражнений есть отдых и темп',await E("W.weeks.every(w=>w.days.every(d=>d.ex.every(e=>e[6]>0&&/Темп \\d-\\d-[\\dX]/.test(e[5])&&!/undefined/.test(e.join()))))"))
    ok('порядок: после 24 тренировок фаза 2, после 48 — фаза 3',await E("(()=>{const q=auSeq(W);let a=0,at={};q.forEach(([t,n])=>{at[a]=t;a+=n});return at[24]===3&&at[48]===7&&a===66})()"))
    ok('перед фазой 3 добавляется неделя отдыха',await E("W.restAt[48]===7"))
    no=await E("[...new Set(W.weeks.flatMap(w=>w.days.flatMap(d=>d.ex.map(e=>e[0]))))].filter(n=>!MEDIA[n])")
    print('без анимации:',no)
    await E("show('body')");await pg.wait_for_timeout(200)
    if O:await pg.screenshot(path=O+'/wv_list.png',full_page=True)
    await E("authOpen(W)");await pg.wait_for_timeout(300)
    if O:await pg.screenshot(path=O+'/wv_prog.png')
    await E("el('bodyDays').querySelector('.disc').click()");await pg.wait_for_timeout(200);await E("el('dayStart').click()");await pg.wait_for_timeout(400)
    ok('тренировка запущена, пара А1/А2',await E("!!current&&!!wkGroup(0)&&wkAlt(0)&&!wkAlt(1)"))
    await E("el('exList').querySelectorAll('.wk-sets .chk')[0].click()");await pg.wait_for_timeout(600)
    ok('после подхода А1 идёт отдых, упражнение пока то же',await E("current.idx===0&&!el('wkRest').hidden"))
    if O:await pg.screenshot(path=O+'/wv_set.png')
    await E("restEnd=Date.now()-1");await pg.wait_for_timeout(900)
    ok('после отдыха переключилось на А2',await E("current.idx===1"),await E("current.idx"))
    await E("el('exList').querySelectorAll('.wk-sets .chk')[0].click()");await pg.wait_for_timeout(300);await E("restEnd=Date.now()-1");await pg.wait_for_timeout(900)
    ok('после А2 и отдыха — снова А1',await E("current.idx===0"),await E("current.idx"))
    await E("current=null;safe.set([{date:localDate(),ts:Date.now()-1e6,name:'Вал · Пн · верх',au:{id:'wave9',w:0},log:{'Жим гантелей на наклонной скамье · по 5':[{done:true,r:5,w:30}]}}])")
    w=await E("prSug(W.weeks[1].days[0].ex[0],{au:{id:'wave9',w:1},sec:'body'},null)")
    ok('вес на 15 повторов считается от результата на 5 и меньше',w and 0<w['w'][0]<30,w and w['why'])
    ok('без ошибок JS',not errs,errs[:3]);await b.close()
asyncio.run(m());print(f'{sum(R)}/{len(R)}'+(' PASS' if all(R) else ''))
