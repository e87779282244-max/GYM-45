# Окошки подходов видны и не сжаты во всех программах на экране высотой с телефон.
# Запуск: python3 tests/sets_visible_check.py index.html
import asyncio,sys,os
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
JS="""(async()=>{const clip=[],hidden=[];let n=0;
  for(const p of auAll()){const days=(p.weeks||[]).flatMap(w=>w.days||[]).concat(p.ex?[p]:[]);for(const d of days){if(!d.ex)continue;
    try{current=null;clearDraft();startWorkout(Object.assign({},d,{au:{id:p.id,w:0},sec:p.sec||'body'}),false);el('dayStart').click();el('gvtModal').hidden=true;}catch(e){continue}
    if(!current)continue;for(let i=0;i<current.program.ex.length;i++){goEx(i);const s=el('exList').querySelector('.wk-sets');if(!s)continue;n++;
      const c=s.closest('.wk-card'),row=s.querySelector('.set-row.cur');const id=p.id+': '+current.program.ex[i][0];
      if(s.getBoundingClientRect().height<s.scrollHeight-2)clip.push(id);
      const a=row&&row.getBoundingClientRect(),b=c.getBoundingClientRect();if(!a||a.height<30||a.top<b.top-1||a.bottom>b.bottom+1)hidden.push(id);}}}
  return {n,clip:clip.slice(0,5),nc:clip.length,hidden:hidden.slice(0,5),nh:hidden.length};})()"""
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h in [(393,795),(375,620)]:
      pg=await b.new_page(viewport={'width':w,'height':h});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('file://'+H);await pg.wait_for_timeout(600);await pg.evaluate("el('login').style.display='none'")
      r=await pg.evaluate(JS)
      ok(f'{w}×{h}: список подходов не сжат',r['n']>100 and r['nc']==0,r)
      ok(f'{w}×{h}: текущий подход на виду',r['nh']==0,[r['nh'],r['hidden']])
      ok(f'{w}×{h}: без ошибок JS',not errs,errs[:3]);await pg.close()
    await b.close()
asyncio.run(m());print(f'{sum(R)}/{len(R)}'+(' PASS' if all(R) else ''))
