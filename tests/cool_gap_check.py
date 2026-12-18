# Заминка: пауза-переход между упражнениями и звуковые сигналы.
# Середина — сигнал, за 5 с до конца — 5 коротких (5-4-3-2-1), конец — длинный; затем пауза CL_GAP с следующим упражнением,
# в паузе 3-2-1 и сигнал старта. Пауза переживает перезапуск. Запуск: python3 tests/cool_gap_check.py index.html
import asyncio,sys,os,shutil,tempfile,http.server,threading,functools
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);tmp=tempfile.mkdtemp();shutil.copy(H,tmp+'/index.html');os.symlink(os.path.dirname(H)+'/media',tmp+'/media')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':390,'height':844});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate
    await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');await pg.wait_for_timeout(600);await E("el('login').style.display='none'")
    await E("window.BEEPS=[];beep=function(f,d,v){BEEPS.push([CL?(CL.g?'g':'w'):'-',CL?CL.t:null,f,d]);};coolStart(['0613','1419','1377']);clearInterval(CL.tm)")
    T=lambda n:E(f"for(let k=0;k<{n};k++)coolTick()")
    await T(30);ok('середина: сигнал и «Смени сторону»',await E("BEEPS.length===1&&BEEPS[0][1]===30&&el('clSide').textContent==='Смени сторону'"))
    await T(29);ok('5 коротких на 5-4-3-2-1',await E("BEEPS.length===6&&BEEPS.slice(1).map(b=>b[1]).join()==='5,4,3,2,1'"))
    await T(1);ok('конец — пауза 15 с со следующим упражнением',await E("CL.g===1&&CL.i===1&&CL.t===CL_GAP&&el('clStep').textContent==='Переход · дальше 2 из 3'&&el('clNext').textContent==='Начать сейчас ›'"))
    await T(15);ok('3-2-1 и старт, упражнение 1:00',await E("BEEPS.slice(7).map(b=>b[1]).join()==='3,2,1,0'&&!CL.g&&CL.t===60&&el('clStep').textContent==='Заминка · 2 из 3'"))
    await T(30);ok('без сторон — «Половина»',await E("el('clSide').textContent==='Половина'"))
    await E("el('clNext').click();CL.t=7;coolSave()");await pg.reload();await pg.wait_for_timeout(900)
    ok('после перезапуска та же пауза, на паузе',await E("CL&&CL.g===1&&CL.i===2&&CL.t===7&&!CL.run"))
    await E("el('clNext').click()");ok('«Начать сейчас» → последнее, «Завершить»',await E("!CL.g&&CL.i===2&&el('clNext').textContent==='Завершить'"))
    await E("clearInterval(CL.tm);CL.t=1;coolTick()");ok('после последнего — без паузы, закрыто',await E("!CL&&el('coolPlay').hidden"))
    ok('без ошибок JS',not errs,errs[:3]);await b.close()
asyncio.run(m());print(f'{sum(R)}/{len(R)}'+(' PASS' if all(R) else ''))
