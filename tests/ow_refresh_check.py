# «Shadowmourne»: после завершённой тренировки карточка программы показывает следующий день, а не старый
import asyncio,os,sys
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);R=[]
def ok(n,c,d=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(d) if d else ''))
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':390,'height':844});E=pg.evaluate;errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file://'+H);await pg.wait_for_timeout(600)
    await E("el('login')&&(el('login').style.display='none');show('body');authOpen(OW_PROG)");await pg.wait_for_timeout(200)
    await pg.click('.au-start');await pg.wait_for_timeout(200)
    await pg.click('.au-go');await pg.wait_for_timeout(300);await E("el('dayStart')&&el('dayStart').click()");await pg.wait_for_timeout(200)
    await E("current.sets.forEach((se,i)=>se.filter(s=>!s.warm).forEach(s=>{s.done=true;s.r=current.program.ex[i][2];}));current.rirEx={};finishWorkout();el('coolModal').hidden=true;el('gvtModal').hidden=true")
    await pg.wait_for_timeout(300)
    t=await E("el('owCard').innerText+'|'+el('owCard').querySelector('.au-go').textContent")
    ok('после тренировки карточка: тренировка 2 из 12, кнопка «Ноги · LIGHT»','тренировка 2 из 12' in t and 'Ноги · LIGHT' in t and 'тренировок: 1' in t,t.replace('\n',' '))
    # устаревшая карточка: подсовываем старую позицию и жмём — должно обновиться, а не открыть чужой день
    await E("owRender(OW_PROG);const b=el('owCard').querySelector('.au-go');window._stale=b;")
    await E("(()=>{const v=auSt();v.act.opwave.base=1;auSave(v);})()")  # позиция изменилась снаружи: 0 вместо 1
    await E("window._stale.click()");await pg.wait_for_timeout(200)
    t2=await E("el('owCard').innerText")
    ok('кнопка при устаревшей карточке обновляет экран, тренировку не открывает','тренировка 1 из 12' in t2,t2.replace('\n',' ')[:80])
    ok('без ошибок JS',not errs,errs)
    await b.close()
asyncio.run(m());print(f'{sum(R)}/{len(R)}'+(' PASS' if all(R) else ''))
