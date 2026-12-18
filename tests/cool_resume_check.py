# Заминка переживает перезапуск приложения: то же упражнение и время, на паузе; после «Пропустить»/конца не возвращается; кнопка в обзоре дня.
# Запуск: python3 tests/cool_resume_check.py index.html [скриншот.png]
import asyncio,sys,os,shutil,tempfile,http.server,threading,functools
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);O=sys.argv[2] if len(sys.argv)>2 else None;tmp=tempfile.mkdtemp();shutil.copy(H,tmp+'/index.html');os.symlink(os.path.dirname(H)+'/media',tmp+'/media')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':390,'height':844});pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate
    async def reload():
      await pg.reload();await pg.wait_for_timeout(900);await E("el('login').style.display='none'")
    await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');await reload()
    await E("coolStart(['0613','1512','1377']);el('clNext').click();el('clNext').click();CL.t=42");await pg.wait_for_timeout(1300)
    t=await E("CL.t");await reload()
    ok('после перезапуска заминка на том же упражнении',await E("!el('coolPlay').hidden&&CL&&CL.i===1&&el('clStep').textContent==='Заминка · 2 из 3'"))
    ok('время сохранено, на паузе',await E(f"CL.t==={t}&&!CL.run&&el('clPause').textContent==='Продолжить'"),t)
    if O:await pg.screenshot(path=O)
    await E("el('clPause').click()");await pg.wait_for_timeout(1300);ok('«Продолжить» — таймер идёт',await E(f"CL.t<{t}"))
    await E("el('clSkip').click()");await reload();ok('после «Пропустить» не возвращается',await E("el('coolPlay').hidden&&!CL"))
    await E("coolStart(['0613']);el('clNext').click()");await reload();ok('после завершения не возвращается',await E("el('coolPlay').hidden&&!CL"))
    await E("localStorage.setItem('g45_cool',JSON.stringify({L:['0613'],i:0,t:30,at:Date.now()-4*3600e3}))");await reload()
    ok('старая (больше 3 часов) не открывается',await E("el('coolPlay').hidden&&!localStorage.getItem('g45_cool')"))
    await E("show('body');authSetWeek(AUTH.find(p=>p.id==='wl'),0);authOpen(AUTH.find(p=>p.id==='wl'));el('bodyDays').querySelectorAll('.disc')[1].click()");await pg.wait_for_timeout(200)
    await E("el('dayCoolGo').click()");await pg.wait_for_timeout(200);ok('в обзоре дня кнопка «Начать заминку» запускает',await E("!el('coolPlay').hidden&&!!CL&&CL.i===0"))
    ok('без ошибок JS',not errs,errs[:3]);await b.close()
asyncio.run(m());print(f'{sum(R)}/{len(R)}'+(' PASS' if all(R) else ''))
