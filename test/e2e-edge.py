# 邊界情況：每一項都用 assert 檢查。真的 Chrome，加上假時鐘；多分頁與觸控用 Chrome 自己的行為。
import http.server,threading,functools,os,json
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=s.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{s.server_port}/index.html';NEXT="document.querySelector('.k.n[data-k]:not([data-k^=Shift])')?.dataset.k+(document.querySelector('.k.n[data-k^=Shift]')?'+':'')"
count=0;errs=[]
def ok(name,cond,info=''):
  global count;assert cond,f'{name} {info}';count+=1;print('通過',name)
game=lambda p:p.evaluate("JSON.parse(localStorage['dlk-game'])")
hide=lambda p,v:p.evaluate("v=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}",v)
def press(p,n=1):
  for _ in range(n):
    k=p.evaluate(NEXT);p.clock.run_for(120);p.keyboard.press(('Shift+' if k.endswith('+') else '')+k.replace('+',''))
def article(p):
  t=p.inner_text('#ti')
  for _ in range(900):
    if not p.evaluate("document.getElementById('res').hidden"):return
    if '剩' in p.inner_text('#ti') and p.locator('#txt .d,#txt .e').count()==0 and _>50:return
    press(p)
with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'))
  def ctx(init=None,fake=True,**k):
    x=b.new_context(viewport={'width':1200,'height':900},bypass_csp=True,**k);x.route('**/fonts.g*/**',lambda r:r.abort())
    if init:x.add_init_script(init)
    return x
  def page(x,fake=True):
    p=x.new_page();p.on('pageerror',lambda e:errs.append(str(e)))
    if fake:p.clock.install(time='2026-12-24T14:00:00+08:00')
    p.goto(U,wait_until='commit');p.wait_for_selector('#txt .c,#txt span',timeout=15000);p.wait_for_function("document.getElementById('coin').textContent!=='0'",timeout=5000);p.wait_for_timeout(60)
    if p.evaluate('hi.open'):p.click('[data-lv=text]')
    return p

  # 計時練習與中途切換
  x=ctx();p=page(x);p.select_option('#mins','3');press(p,5);p.clock.run_for(600);ok('計時從第一個鍵開始','剩' in p.inner_text('#ti'))
  p.keyboard.press('Escape');p.clock.run_for(600);ok('計時中按 Esc 會取消計時','剩' not in p.inner_text('#ti') and p.locator('#txt .d').count()==0)
  press(p,5);p.click('[data-lang=en]');p.clock.run_for(600);ok('計時中換語言會取消計時','剩' not in p.inner_text('#ti') and p.locator('#txt .d').count()==0)
  p.locator('#desk').focus();press(p,5);n=p.locator('#txt .d').count();p.click('[data-go=home]');p.keyboard.press('a');p.clock.run_for(5000);p.click('[data-go=type]');ok('換到別頁再回來，打字進度還在，別頁的按鍵不算',p.locator('#txt .d').count()==n and '剩' in p.inner_text('#ti'))
  p.click('#snd');p.keyboard.press('b');ok('對話框開著時按鍵不會打字',p.locator('#txt .d').count()==n);p.keyboard.press('Escape');ok('對話框的 Esc 只關對話框',p.locator('#txt .d').count()==n and p.locator('dialog[open]').count()==0)
  p.locator('#desk').focus();p.keyboard.press('Tab');p.keyboard.press('Space');ok('用 Tab 移到按鈕後，空白鍵是按按鈕不是打字',p.locator('#txt .d').count()==0)
  # 輸入法模式配合計時
  p.select_option('#mins','0');p.click('[data-lang=zh]');p.click('#imeb');p.select_option('#mins','3');ok('輸入法模式選完時間，游標在輸入框',p.evaluate("document.activeElement.id")=='ime')
  cdp=x.new_cdp_session(p);cdp.send('Input.insertText',{'text':p.inner_text('#txt')[:3]});p.clock.run_for(600);ok('輸入法模式也會開始計時','剩' in p.inner_text('#ti'))
  p.keyboard.press('Escape');p.clock.run_for(600);ok('輸入法模式按 Esc 會重打',p.input_value('#ime')=='' and '剩' not in p.inner_text('#ti'))
  t0=p.inner_text('#ti');full=''.join(p.locator('#txt [data-i]').all_inner_texts());cdp.send('Input.insertText',{'text':full});p.clock.run_for(600);ok('輸入法計時打完一篇會接下一篇',p.input_value('#ime')=='' and p.is_enabled('#ime') and '剩' in p.inner_text('#ti') and t0 not in p.inner_text('#ti'))
  r=p.evaluate("JSON.parse(localStorage['dlk-runs']).at(-1)");ok('整段送入時速度仍是有限數字',r['kd']=='ime' and isinstance(r['s'],int));p.click('#imeb');p.select_option('#mins','0')
  # 刷獎勵
  p.click('[data-mode=mine]');c0=game(p);p.fill('#mytxt','好');p.click('#use');article(p);c1=game(p);ok('自己貼一個字，拿不到小魚乾',c1['coin']==c0['coin'] and c1['bait']==c0['bait'] and '太短' in p.inner_text('#res'))
  p.fill('#mytxt','<img src=x onerror=alert(1)>你好');p.click('#use');ok('貼上的標籤不會變成網頁元素',p.locator('#txt img').count()==0)
  p.click('[data-lang=en]');p.fill('#mytxt','<b>hi</b> there');p.click('#use');ok('英文文章的角括號有跳脫',p.locator('#txt b').count()==0 and '<b>hi</b>' in p.inner_text('#txt'))
  p.click('[data-lang=zh]');p.click('[data-mode=text]');p.click('[data-hint="2"]');p.locator('#desk').focus();press(p,3);p.click('[data-hint="1"]');article(p);ok('途中看過提示，成績記提示最多的那次',p.evaluate("JSON.parse(localStorage['dlk-runs']).at(-1).h")==2)
  p.click('[data-hint="2"]');p.click('#again')
  # 一邊番茄鐘一邊打字
  p.click('[data-go=focus]');p.fill('#tfocus','5');p.locator('#tfocus').blur();p.click('#fgo');p.click('[data-go=type]');p.locator('#desk').focus();press(p,20);n=p.locator('#txt .d').count();c0=game(p)['coin'];p.clock.run_for(5*60*1000);ok('打字途中番茄鐘完成：有付錢，打字進度不受影響',game(p)['coin']==c0+5 and p.locator('#txt .d').count()==n);press(p,2);ok('完成後可以繼續打',p.evaluate("document.activeElement.id")=='desk')
  # 釣魚
  p.click('[data-go=fish]');b0=game(p)['bait'];p.click('#cast');hide(p,True);p.clock.run_for(20000);ok('等魚時切到別的分頁，魚餌還在',game(p)['bait']==b0 and p.inner_text('#cast')=='拋竿');hide(p,False)
  q=x.new_page();q.on('pageerror',lambda e:errs.append('q '+str(e)));q.clock.install(time=p.evaluate('Date.now()')/1000);q.goto(U,wait_until='commit');q.wait_for_function("document.getElementById('coin').textContent!=='0'");q.click('[data-go=focus]')
  q.click('#fskip');p.click('#cast');q.click('#fgo');p.wait_for_timeout(200);p.clock.run_for(9000);ok('等魚時別的分頁開始專心：收竿、不扣餌',p.is_disabled('#cast') and game(p)['bait']==b0 and p.is_visible('#pill'))
  # 兩個分頁
  c0=game(p)['coin'];q.clock.run_for(5*60*1000);p.clock.run_for(5*60*1000);q.clock.run_for(500);ok('兩個分頁同時等到時間到，只付一次',game(p)['coin']==c0+5 and game(q)['coin']==c0+5,(c0,game(p)['coin']))
  p.click('[data-go=home]');q.click('[data-go=home]');q.locator('[data-pet=cat]').dispatch_event('click');q.fill('#pname','阿福');q.locator('#pname').blur();p.wait_for_function("document.querySelector('#pname').value==='阿福'");p.locator('[data-pet=cat]').dispatch_event('click');g=game(p);ok('兩個分頁輪流操作，名字與感情都留下',g['name']=='阿福' and g['zoo']['cat']['xp']>=2)
  q.close()
  # 動物走路：點到正在走的動物要停在原地，不能坐著滑行；走到一半重畫也不會瞬移
  X="(()=>{const e=document.querySelector('[data-pet=cat]'),m=e.style.transform.match(/[\\d.]+/);return[+m[0],!!e.querySelector('.walking,.hopping')]})()"
  hits=0
  for _ in range(2000):  # 走動是隨機的，多等幾輪，點到四次就停
    p.clock.run_for(300);w=p.evaluate(X)
    if not w[1]:continue
    p.clock.run_for(200);w=p.evaluate(X)
    if not w[1]:continue
    if hits==0:
      a1=p.evaluate(X)[0];p.evaluate("document.querySelector('[data-who=cat]').click()");a2=p.evaluate(X);ok('走到一半重畫房間：還在原地，也還在走',abs(a1-a2[0])<12 and a2[1],(a1,a2));p.clock.run_for(100)
      if not p.evaluate(X)[1]:continue
    p.locator('[data-pet=cat]').dispatch_event('click');b1=p.evaluate(X);seq=[]
    for _ in range(12):p.clock.run_for(100);seq.append(p.evaluate(X))
    assert not b1[1] and all(q0==b1 for q0 in seq),('滑行',b1,seq);hits+=1
    if hits>=4:break
  ok('走路中被點四次，每次都停在原地坐下',hits>=4,hits)
  # 鍵盤操作小窩
  it=p.locator('[data-it=window]');it.focus();x0=game(p)['room']['window'][0];p.keyboard.press('ArrowRight');ok('方向鍵移動家具，焦點還在',game(p)['room']['window'][0]>x0 and p.evaluate("document.activeElement.dataset.it")=='window');p.keyboard.press('Enter');p.keyboard.press('Enter');ok('Enter 可以選取家具',p.is_visible('#ptools'))
  p.locator('[data-coat=ginger]').focus();p.keyboard.press('Enter');ok('換毛色後焦點還在',p.evaluate("document.activeElement.dataset.coat")=='ginger')
  x.close()

  # 壞掉的存檔
  bad={'dlk-game':'{"v":1,"coin":12,"own":["sofa"]}','dlk-cfg':'{"lang":"zh","mode":"keys","ix":null,"les":{"zh":"x"},"mine":5,"hint":9}','dlk-runs':'[null,{"at":1}]','dlk-timer':'{"st":"run","end":"x"}','dlk-vol':'"loud"','dlk-amb':'"zzz"','dlk-tab':'"nope"','dlk-tcfg':'7'}
  x=ctx("for(const[k,v]of Object.entries("+json.dumps(bad)+"))if(!sessionStorage.done)localStorage[k]=v;sessionStorage.done=1");p=page(x);
  for t in ['focus','fish','home','type']:p.click(f'[data-go={t}]')
  ok('存檔缺欄位或壞掉，四頁都能開，原本的錢還在',game(p)['coin']>=12 and not errs,errs);x.close()
  # 1.0 的設定與成績
  x=ctx("""if(!sessionStorage.done){localStorage['dlk-cfg']=JSON.stringify({lang:'en',mode:'text',hint:1,ime:false,ix:{zh:3,en:2},les:{zh:1,en:0},mine:{zh:'舊文章',en:''}});localStorage['dlk-runs']=JSON.stringify([{at:1,l:'en',m:'text',kd:'en',s:33,a:.95,ms:60000,h:1,k:{KeyA:[5,1,900]}}])}sessionStorage.done=1""")
  p=page(x);ok('1.0 的設定與成績照用',p.get_attribute('[data-lang=en]','aria-pressed')=='true' and p.input_value('#pick')=='2' and '33' in p.inner_text('#ch') and game(p)['coin']==50);x.close()
  # localStorage 不可用
  x=ctx("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('no','SecurityError')}})");p=page(x);c0=int(p.inner_text('#coin'));article(p);ok('不能存檔時照樣能玩',int(p.inner_text('#coin'))>c0);x.close()
  # 雲端慢三秒才回應，裡面有舊進度（假的 window.claude.use）
  old={'v':1,'t':1,'coin':300,'bait':7,'gift':True,'name':'雲朵','own':['window','sofa'],'pals':[],'tank':[],'dex':{'carp':{'n':1,'max':'<img src=x>'}}}
  x=ctx("(()=>{const D={'data/users/u/lists/save/main':"+json.dumps(old)+"};window.D=D;const doc=k=>({get:()=>new Promise(r=>setTimeout(()=>r({exists:k in D,data:()=>D[k],metadata:{fromCache:false}}),3000)),set:async v=>{D[k]=JSON.parse(JSON.stringify(v))}});const db={doc,collection:b=>({doc:i=>doc(b+'/'+i),orderBy:()=>({limit:()=>({get:async()=>({docs:[],metadata:{fromCache:false}})})})})};window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>'u'}:null}})()")
  p=x.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.clock.install(time='2026-12-24T14:00:00+08:00');p.goto(U,wait_until='commit');p.wait_for_selector('#txt .c');article(p);p.clock.run_for(9000)
  # 雲端回應後還要合併再寫回，中間有真的非同步步驟，假時鐘一次跑完可能會錯過，所以分段等
  for _ in range(30):
    if p.evaluate("D['data/users/u/lists/save/main'].coin")==game(p)['coin']:break
    p.clock.run_for(1000);p.wait_for_timeout(50)
  ok('等雲端時打的那篇算進舊進度，不重發新手禮',game(p)['coin'] in(321,336) and game(p)['bait']==8 and game(p)['name']=='雲朵' and p.evaluate("D['data/users/u/lists/save/main'].coin")==game(p)['coin'],game(p));p.click('[data-go=fish]');ok('雲端資料裡的標籤不會變成網頁元素',p.locator('#dex img').count()==0);x.close()
  # 減少動態效果
  x=ctx(reduced_motion='reduce');p=page(x);p.click('[data-go=home]');a0=p.evaluate("document.querySelector('[data-pet=cat]').style.transform");p.clock.run_for(60000);ok('減少動態效果時動物不走動、沒有動畫',p.evaluate("document.querySelector('[data-pet=cat]').style.transform")==a0 and p.evaluate("document.getAnimations().length")==0);x.close()
  # 觸控拖曳與捲動（真的時鐘，用 Chrome 的觸控事件）
  x=b.new_context(viewport={'width':390,'height':500},has_touch=True,is_mobile=True);x.route('**/fonts.g*/**',lambda r:r.abort());p=page(x,False);p.wait_for_timeout(500);p.click('[data-go=home]');cdp=x.new_cdp_session(p)
  def swipe(x0,y0,x1,y1):
    f=lambda t,px=None,py=None:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if px is None else [{'x':px,'y':py}]})
    f('touchStart',x0,y0)
    for i in range(1,11):f('touchMove',x0+(x1-x0)*i/10,y0+(y1-y0)*i/10);p.wait_for_timeout(16)
    f('touchEnd');p.wait_for_timeout(400)
  bx=p.locator('[data-it=window]').bounding_box();cx,cy=bx['x']+bx['width']/2,bx['y']+bx['height']/2;r0=game(p)['room']['window'];swipe(cx,cy,cx-80,cy-60);r1=game(p)['room']['window'];ok('手指拖家具：家具動、頁面不捲',r1[0]<r0[0]-10 and p.evaluate('scrollY')==0,(r0,r1,p.evaluate('scrollY')))
  rm=p.locator('#room').bounding_box();swipe(rm['x']+rm['width']-12,rm['y']+rm['height']-10,rm['x']+rm['width']-12,rm['y']+rm['height']-130);ok('手指滑空白處：頁面可以捲',p.evaluate('scrollY')>40);p.evaluate('scrollTo(0,0)')
  bx=p.locator('[data-pet=cat]').bounding_box();cx,cy=bx['x']+bx['width']/2,bx['y']+bx['height']*.7;swipe(cx,cy,cx,cy-100);ok('從貓身上往上滑也能捲',p.evaluate('scrollY')>30)
  x.close();ok('全程沒有頁面錯誤',not errs,errs);b.close()
print(f'共 {count} 項通過')
