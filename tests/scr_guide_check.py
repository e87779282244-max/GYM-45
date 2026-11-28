# «Описание программы» на своих экранах: GVT, 5/3/1, «Здравствуй, пол!», кроссфит — кнопка есть, описание открывается и закрывается
# Запуск: python3 tests/scr_guide_check.py index.html
import asyncio,sys,os,shutil,tempfile,http.server,threading,functools
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);tmp=tempfile.mkdtemp();shutil.copy(H,tmp+'/index.html');os.symlink(os.path.dirname(H)+'/media',tmp+'/media')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
SHOT=os.environ.get('SHOT');R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(**p.devices['iPhone 13']);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');await pg.wait_for_timeout(400);await pg.evaluate("el('login').style.display='none'")
    for id,word in [('gvt','40X0'),('w531','ТМ'),('hc','ступен'),('cross','AMRAP')]:
      await pg.evaluate(f"show('{id}')");await pg.wait_for_timeout(250)
      btn=pg.locator(f'#scr-{id} .scr-guide-btn')
      ok(f'{id}: кнопка «Описание программы» видна',await btn.count()==1 and await btn.is_visible())
      await btn.click();await pg.wait_for_timeout(100)
      t=await pg.evaluate("el('guideModal').hidden?'':el('guideBody').innerText")
      ok(f'{id}: описание по шагам открылось',word in t and len(t)>500,len(t))
      if SHOT and id=='w531':await pg.screenshot(path=SHOT+'/w531_guide.png')
      await pg.click('#guideClose');ok(f'{id}: закрывается',await pg.evaluate("el('guideModal').hidden"))
    ok('без ошибок JS',not errs,errs[:3])
    await b.close()
asyncio.run(m());print(f'{sum(R)}/{len(R)}'+(' PASS' if all(R) else ''))
