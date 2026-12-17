# Сводка для виджета на экран «Домой» — на подменённом Firebase с проверкой правил доступа (без сети).
# Запуск: python3 tests/widget_check.py index.html [папка_скриншотов]
import asyncio,os,sys,shutil,tempfile,http.server,threading,functools,json
from playwright.async_api import async_playwright
HTML=os.path.abspath(sys.argv[1]);SHOT=sys.argv[2] if len(sys.argv)>2 else None
tmp=tempfile.mkdtemp();shutil.copy(HTML,tmp+'/index.html')
if os.path.isdir(os.path.dirname(HTML)+'/media'):os.symlink(os.path.dirname(HTML)+'/media',tmp+'/media')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=tmp))
threading.Thread(target=srv.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html'
R=[]
def ok(n,c,x=''):R.append(bool(c));print(('PASS ' if c else 'FAIL ')+n+(' · '+str(x) if x!='' else ''))
FS={};ACC={};WR=[0];RULES=[False]
DENY={'code':'permission-denied'}
def fs(op,a=None,b=None):
  if op=='get':return FS.get(a)
  if op=='commit':
    WR[0]+=1
    # правила Firestore: в widgets/{код} пишет только тот, у кого этот код записан в users/{uid}/data/widget
    for o in a:
      if o[1].startswith('widgets/') and not(RULES[0] and len(o[1])-8>=32 and any(k.startswith('users/') and k.endswith('/data/widget') and v.get('id')==o[1][8:] for k,v in FS.items())):return DENY
    for o in a:
      if o[0]=='set':FS[o[1]]=o[2]
      else:FS.pop(o[1],None)
    return True
  if op=='signin':
    if a not in ACC:return {'code':'auth/user-not-found'}
    if ACC[a]!=b:return {'code':'auth/invalid-credential'}
    return {'uid':'u_'+str(abs(hash(a))%10**8),'email':a}
  if op=='list':return [k[len(a)+1:] for k in FS if k.startswith(a+'/') and '/' not in k[len(a)+1:]]
  if op=='deluser':ACC.pop(a,None);return True
  if op=='signup':
    if a in ACC:return {'code':'auth/email-already-in-use'}
    if len(b)<6:return {'code':'auth/weak-password'}
    ACC[a]=b;return {'uid':'u_'+str(abs(hash(a))%10**8),'email':a}
MOCK=r'''(()=>{const L=[];let cur=null;try{cur=JSON.parse(localStorage.getItem("__mauth")||"null");}catch(e){}
const setU=u=>{cur=u;localStorage.setItem("__mauth",JSON.stringify(u));L.forEach(f=>f(u));};
const call=async(op,a,b)=>{const r=await window.__fs(op,a,b);if(r&&r.code){const e=new Error(r.code);e.code=r.code;throw e;}return r;};
const wrap=u=>u&&Object.assign({},u,{providerData:[{providerId:u.uid==="u_google"?"google.com":"password"}],
  reauthenticateWithCredential:async c=>{await call("signin",u.email,c.p);},reauthenticateWithPopup:async()=>{},delete:async()=>{await call("deluser",u.email);setU(null);}});
const auth={get currentUser(){return wrap(cur);},onAuthStateChanged(f){L.push(f);setTimeout(()=>f(cur),0);},getRedirectResult:async()=>null,
  signInWithEmailAndPassword:async(m,p)=>{setU(await call("signin",m,p));},createUserWithEmailAndPassword:async(m,p)=>{setU(await call("signup",m,p));},
  sendPasswordResetEmail:async m=>{window.__reset=m;},signOut:async()=>setU(null),signInWithPopup:async()=>{setU({uid:"u_google",email:"g@gmail.com"});}};
const ref=p=>({set:v=>call("commit",[["set",p,v]]),collection:c=>({doc:d=>ref(p+"/"+c+"/"+d),get:async()=>{const ids=await window.__fs("list",p+"/"+c);return {forEach:f=>ids.forEach(id=>f({id}))};}}),path:p,get:async()=>{const v=await window.__fs("get",p);return {exists:v!=null,data:()=>v};}});
const store={collection:c=>({doc:d=>ref(c+"/"+d)}),batch(){const ops=[];return {set:(r,v)=>ops.push(["set",r.path,v]),delete:r=>ops.push(["del",r.path]),commit:()=>call("commit",ops)};}};
const fb={apps:[],initializeApp(c){fb.apps.push(c);window.__cfg=c;},auth:()=>auth,firestore:()=>store};fb.auth.GoogleAuthProvider=function(){};fb.auth.EmailAuthProvider={credential:(m,p)=>({m,p})};window.firebase=fb;})();'''
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch();errs=[]
    async def dev():
      c=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2);await c.expose_function('__fs',fs);await c.add_init_script(MOCK)
      pg=await c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));await pg.goto(URL);await pg.wait_for_timeout(400);return c,pg
    wid=lambda:[k for k in FS if k.startswith('widgets/')]
    data=lambda:json.loads(FS[wid()[0]]['d'])
    A,a=await dev();E=a.evaluate
    await a.fill('#email','ev@mail.ru');await a.fill('#pass','secret77');await a.click('#fbReg');await a.wait_for_timeout(900)
    await E("show('profile')")
    ok('по умолчанию выключен, наружу ничего не пишется',await E("!!el('wgGo')") and not wid())
    await a.click('#wgGo');await a.wait_for_timeout(400)
    ok('правила не обновлены — понятная ошибка, код не остался',await E("el('wgMsg').textContent.includes('обнови правила')&&!WG.code") and not wid() and not any(k.endswith('/data/widget') for k in FS))
    RULES[0]=True
    await a.click('#wgGo');await a.wait_for_timeout(400)
    code=await E("WG.code");ok('включён: код 40 знаков, сводка в облаке',len(code)==40 and wid()==['widgets/'+code],code[:4]+'…')
    if SHOT:await a.screenshot(path=SHOT+'/wg-on.png')
    ok('без программы: next нет, вода и питание есть','next' not in data() and data()['water']['ml']==0 and data()['food']['k']==0,data())
    # программа, вода, питание
    await E("authOpen(OW_PROG)");await a.wait_for_timeout(150);await E("document.querySelector('#owCard .au-start').click()")
    await E("wtAdd(500,'water')");await a.wait_for_timeout(2300)
    d=data();ok('вода 500 мл дошла сама',d['water']['ml']==500,d['water'])
    n=d.get('next') or {};ok('ближайшая: Грудь LIGHT 1/12 и упражнения',n.get('t')=='Грудь' and n.get('mode')=='LIGHT' and n.get('num')==1 and len(n['ex'])==3 and n['ex'][0]['s']=='2→10→2' and n['ex'][1]['s']=='3×15',n)
    await E("""()=>{const p=OW_PROG,x=auPlanNext(p);auPlanStart(p,x);el('dayStart').click();current.sets.forEach((se,i)=>se.filter(s=>!s.warm).forEach(s=>{s.done=true;s.r=15;if(!(s.w>0))s.w=20;}));current.rirEx={};finishWorkout();el('coolModal').hidden=true;el('gvtModal').hidden=true;}""")
    await a.wait_for_timeout(2300);n=data()['next']
    ok('после тренировки: Ноги LIGHT 2/12, отдых ~24 ч, неделя 1',n['t']=='Ноги' and n['num']==2 and abs(n['until']/1000-__import__('time').time()-86400)<120 and data()['week']['d']==1,[n['num'],data()['week']])
    for _ in range(7):
      await E("""()=>{const p=OW_PROG,x=auPlanNext(p);auPlanStart(p,x);el('dayStart').click();current.sets.forEach((se,i)=>se.filter(s=>!s.warm).forEach(s=>{s.done=true;s.r=current.program.ex[i][2];if(!(s.w>0))s.w=20;}));current.rirEx={};finishWorkout();el('coolModal').hidden=true;el('gvtModal').hidden=true;}""")
    await a.wait_for_timeout(2300);n=data()['next'];ok('тяжёлый день: лесенка + 3×3',n['num']==9 and n['mode']=='HEAVY' and n['ex'][0]['s']=='10→3, 3×3',n['ex'])
    before=await E("JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))")
    await E("wgData()");ok('сборка сводки ничего не меняет в записях',before==await E("JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))"))
    raw=FS[wid()[0]];s=json.dumps(raw,ensure_ascii=False);uid=await E("CLOUD_UID")
    ok('в сводке нет почты, uid и лишних полей','ev@mail.ru' not in s and uid not in s and set(raw)=={'d','at'} and len(s)<6000,len(s))
    # GVT и 5/3/1 не ломают сводку
    gv=await E("""()=>{const P=g2New({start:localDate(),rest:2,stepM:5,stepDb:2,bw:80});const v=g2Store();if(!v.progs.some(x=>x.id===P.id)){v.progs.push(P);}v.activeId=P.id;g2Save(v);const x=mpList().find(x=>x.k==='gvt2');return [!!x,wgEx(x)];}""")
    ok('GVT: программа в списке, сводка собирается',gv[0] and await E("!!wgData().next"),gv[1][:2])
    # перезапуск и второе устройство: код тот же
    await a.reload();await a.wait_for_timeout(900);ok('после перезапуска код тот же',await E("WG.code")==code)
    B,bb=await dev();await bb.fill('#email','ev@mail.ru');await bb.fill('#pass','secret77');await bb.click('#loginBtn');await bb.wait_for_timeout(900)
    ok('второе устройство получает тот же код',await bb.evaluate("WG.code")==code)
    await bb.evaluate("show('profile')");await bb.click('#fbOut');await bb.wait_for_timeout(400)
    ok('выход: код забыт, сводка не тронута',await bb.evaluate("WG.code===''&&!el('wgAcc')") and len(wid())==1)
    await E("show('profile')");await a.click('#wgOff');await a.wait_for_timeout(400)
    ok('выключение удаляет сводку и код',not wid() and not any(k.endswith('/data/widget') for k in FS) and await E("!!el('wgGo')"))
    await a.click('#wgGo');await a.wait_for_timeout(400);ok('новое включение — новый код',await E("WG.code")!=code and len(wid())==1)
    await a.click('#fbDelOpen');await a.fill('#fbDelPass','secret77');await a.click('#fbDelGo');await a.wait_for_timeout(2500)
    ok('удаление аккаунта стирает и сводку',not wid() and not [k for k in FS if k.startswith('users/')],list(FS))
    ok('без ошибок JS',not errs,errs[:3]);await b.close()
asyncio.run(m());srv.shutdown();print(f'{sum(R)}/{len(R)}');sys.exit(0 if all(R) else 1)
