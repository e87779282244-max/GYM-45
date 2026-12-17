# Анимация упражнения целиком помещается в рамку: обычная и сжатая карточка тренировки, карточка пары GVT, разные экраны.
# Запуск: python3 tests/media_fit_check.py index.html [папка_скриншотов]
import asyncio,sys,os,shutil,tempfile,http.server,threading,functools
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);O=sys.argv[2] if len(sys.argv)>2 else None;tmp=tempfile.mkdtemp();shutil.copy(H,tmp+'/index.html');os.symlink(os.path.dirname(H)+'/media',tmp+'/media')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
FIT="""()=>[...document.querySelectorAll('.ex-media')].filter(m=>m.offsetParent).map(m=>{const v=m.querySelector('video,img');if(!v)return null;const a=m.getBoundingClientRect(),b=v.getBoundingClientRect();
 return {ok:b.top>=a.top-.5&&b.bottom<=a.bottom+.5&&b.left>=a.left-.5&&b.right<=a.right+.5&&b.height>60&&getComputedStyle(v).objectFit==='contain',box:Math.round(a.height),v:Math.round(b.height),tight:!!m.closest('.tight')};}).filter(Boolean)"""
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch();errs=[]
    for w,h in ((395,858),(375,667),(430,932)):
      c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2);pg=await c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');await pg.wait_for_timeout(400)
      bad=[];n=0;t=0
      for d in range(12):
        k=await pg.evaluate("d=>{el('login').style.display='none';current=null;clearDraft();const x=OW_PROG.weeks.flatMap(w=>w.days)[d]||OW_DAYS[d];startWorkout({name:x.name,focus:OW_PROG.name,ex:x.ex,sec:'body',rest:90,au:{id:'opwave',w:0}},false);el('dayStart').click();return x.ex.length}",d)
        for i in range(k):
          await pg.evaluate("i=>{current.idx=i;renderWorkout();}",i);await pg.wait_for_timeout(120)
          for f in await pg.evaluate(FIT):
            n+=1;t+=f['tight']
            if not f['ok']:bad.append((d+1,i+1,f))
        if O and d==2:
          await pg.evaluate("()=>{current.idx=1;renderWorkout();}");await pg.wait_for_timeout(900);await pg.screenshot(path=f'{O}/fit_{w}.png')
      ok(f'{w}×{h}: все анимации «Тёмной Скорби» целиком',n>40 and not bad,f'{n} шт., сжатых {t} {bad[:2]}')
      await pg.evaluate("""()=>{current=null;clearDraft();const P=g2New({start:localDate(),rest:2,stepM:5,stepDb:2,bw:80}),v=g2Store();if(!v.progs.some(x=>x.id===P.id))v.progs.push(P);v.activeId=P.id;g2Save(v);startWorkout(g2Build(P,g2NextSlot(P)),true);el('dayStart').click();}""");await pg.wait_for_timeout(500)
      f=await pg.evaluate(FIT);ok(f'{w}×{h}: пара GVT целиком',len(f)>=2 and all(x['ok'] for x in f),f)
      if O:await pg.screenshot(path=f'{O}/fit_g2_{w}.png')
      await c.close()
    ok('без ошибок JS',not errs,errs[:3]);await b.close()
asyncio.run(m());srv.shutdown();print(f'{sum(R)}/{len(R)}');sys.exit(0 if all(R) else 1)
