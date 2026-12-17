# Ошибка iPhone: в режиме «поверх музыки» после сворачивания Web Audio «работает», но молчит (сессия звука отключена, браузер этого не знает).
# Модель телефона: звук слышен, только если сессия активна; она оживает, когда режим сброшен в auto и Web Audio запущен заново не раньше 0,7 с после возврата.
# Запуск: python3 tests/sound_silent_check.py index.html
import asyncio,sys,os,shutil,tempfile,http.server,threading,functools
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);tmp=tempfile.mkdtemp();shutil.copy(H,tmp+'/index.html');os.symlink(os.path.dirname(H)+'/media',tmp+'/media')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
MODEL="""(()=>{let type='auto',active=true,fresh=false,vis=0;window.__log=[];window.__heard=[];
 navigator.__defineGetter__('audioSession',()=>window.__S);window.__S={get type(){return type},set type(v){type=v;if(v==='auto'&&performance.now()-vis>700)fresh=true;}};
 window.__hide=()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});active=false;fresh=false;document.dispatchEvent(new Event('visibilitychange'));};
 window.__show=()=>{delete document.hidden;vis=performance.now();document.dispatchEvent(new Event('visibilitychange'));};
 const R=AudioContext.prototype.resume;let made=0;AudioContext.prototype.resume=function(){if(fresh&&type==='ambient'){active=true;fresh=false;}return R.call(this)};
 const O=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){const o=O.call(this);const ctx=this;const s=o.start;o.start=function(t){if(active&&ctx.state==='running'&&type==='ambient')window.__heard.push([Math.round(o.frequency.value),Math.round(performance.now()-vis)]);return s.call(this,t)};return o;};
 const P=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO'&&!this.muted&&active)window.__heard.push(['fb',0]);return P.call(this)};})();"""
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);ctx=await b.new_context(**p.devices['iPhone 13']);await ctx.add_init_script(MODEL);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    E=pg.evaluate;await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');await pg.wait_for_timeout(500);await E("el('login').style.display='none'")
    heard=lambda:E("(()=>{const h=__heard;__heard=[];return h})()")
    REST="startWorkout({name:'Т',focus:'т',sec:'body',ex:[['Жим штанги лёжа',5,'8',60]]},false);el('dayStart').click()"
    await pg.touchscreen.tap(200,5);await pg.wait_for_timeout(300);await E(REST);await heard()
    await E("restStart(60);restEnd=Date.now()+3400");await pg.wait_for_timeout(4200);h=[x[0] for x in await heard()]
    ok('обычный отдых: 3-2-1 и конец слышны',h==[880,880,880,1046,1320],h)
    # свернул и вернулся, до касания таймер закончился позже
    await E("restStart(60);restEnd=Date.now()+6500;__hide()");await pg.wait_for_timeout(600);await E("__show()");await pg.wait_for_timeout(6800);h=[x[0] for x in await heard()]
    ok('свернул → вернулся, экран не трогал: сигналы слышны',h==[880,880,880,1046,1320],h)
    # отдых закончился, пока приложение было свёрнуто: сигнал сразу после возврата, когда iPhone ещё не отдал звук
    await E("restStart(60);restEnd=Date.now()+300;clearInterval(restIv);__hide()");await pg.wait_for_timeout(700);await E("__show();restTick()");await pg.wait_for_timeout(2600);h=await heard()
    ok('отдых закончился в фоне: сигнал звучит после возврата',[x[0] for x in h]==[1046,1320] and h[0][1]<2000,h)
    # вернулся и сразу нажал
    await E("__hide()");await pg.wait_for_timeout(400);await E("__show();window.__old=AC");await pg.wait_for_timeout(900);await pg.touchscreen.tap(200,5);await pg.wait_for_timeout(300);await E("beep(700,.1,.3)");await pg.wait_for_timeout(1300);h=[x[0] for x in await heard()]
    ok('первое касание: новый Web Audio, сигнал слышен',700 in h and await E("AC!==__old&&AC.state==='running'&&!AC_STALE"),h)
    for _ in range(4):
      await E("__hide()");await pg.wait_for_timeout(150);await E("__show()");await pg.wait_for_timeout(200)
    await pg.wait_for_timeout(1500);await E("beep(701,.1,.3)");await pg.wait_for_timeout(1000);h=[x[0] for x in await heard()]
    ok('несколько сворачиваний подряд: звук жив',h==[701],h)
    ok('режим остался «поверх музыки»',await E("navigator.audioSession.type==='ambient'"))
    ok('без ошибок JS',not errs,errs[:3]);await b.close()
asyncio.run(m());srv.shutdown();print(f'{sum(R)}/{len(R)}'+(' PASS' if all(R) else ''));sys.exit(0 if all(R) else 1)
