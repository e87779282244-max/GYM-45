# Внешняя музыка (Яндекс Музыка и др.) не останавливается: сессия звука «ambient», без поддержки — аудио-элемент не запускается.
# Запуск: python3 tests/audio_mix_check.py index.html
import asyncio,sys,os,shutil,tempfile,http.server,threading,functools
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);tmp=tempfile.mkdtemp();shutil.copy(H,tmp+'/index.html');os.symlink(os.path.dirname(H)+'/media',tmp+'/media')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
SPY="window.__audioPlays=0;const P=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO'||!(this instanceof HTMLVideoElement))window.__audioPlays++;return P.call(this)};"
async def run(p,stub):
  b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);ctx=await b.new_context(**p.devices['iPhone 13'])
  await ctx.add_init_script((stub or '')+SPY);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');await pg.wait_for_timeout(500);await pg.evaluate("el('login').style.display='none'")
  for _ in range(3):await pg.touchscreen.tap(200,400);await pg.wait_for_timeout(150)
  r={'type':await pg.evaluate("navigator.audioSession?navigator.audioSession.type:null"),'plays':await pg.evaluate("__audioPlays"),'ac':await pg.evaluate("AC&&AC.state"),'errs':errs}
  await pg.evaluate("AC.suspend()");await pg.wait_for_timeout(100);await pg.evaluate("AC.resume=()=>Promise.reject(new Error('x'));beep(1046,0.2,0.35)");await pg.wait_for_timeout(150)
  r['plays2']=await pg.evaluate("__audioPlays");await b.close();return r
async def m():
  async with async_playwright() as p:
    a=await run(p,"navigator.audioSession={type:'auto'};")
    ok('iOS 17+: сессия звука переключена в «ambient» (музыка не прерывается)',a['type']=='ambient',a['type'])
    ok('iOS 17+: Web Audio работает после касания',a['ac']=='running')
    b=await run(p,None)
    ok('старый iOS: касания не запускают аудио-элемент',b['plays']==0,b['plays'])
    ok('старый iOS: замороженный Web Audio не включает аудио-элемент',b['plays2']==0,b['plays2'])
    ok('без ошибок JS',not a['errs'] and not b['errs'],a['errs'][:2]+b['errs'][:2])
asyncio.run(m());print(f'{sum(R)}/{len(R)}'+(' PASS' if all(R) else ''))
