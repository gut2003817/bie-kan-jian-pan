# 小窩互動：睡在坐墊上、趴在魚缸上撈魚、背對著看魚、家具移動時跟著走、摸太多會生氣
import http.server,threading,functools,json,os,re
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{srv.server_port}/index.html';n=0
def ok(name,c,info=''):
  global n;assert c,f'{name} {info}';n+=1;print('通過',name)
P="""k=>{const e=document.querySelector(`[data-pet=${k}]`),m=new DOMMatrix(getComputedStyle(e).transform);return{x:m.e,y:m.f,low:!!e.querySelector('.breathe'),dip:!!e.querySelector('.dip'),walk:!!e.querySelector('.walking,.hopping'),face:!!e.querySelector('.blink')||e.innerHTML.includes('q3 2.600')}}"""
I="i=>{const m=document.querySelector(`[data-it=${i}]`).getAttribute('transform').match(/[\\d.]+/g);return{x:+m[0],y:+m[1]}}"
def game(room,pals=[],**k):
  return {'v':1,'t':1,'coin':50,'bait':1,'gift':True,'name':'墨墨','coat':'ink','own':list(room),'room':room,'pals':pals,'zoo':{p:{'xp':150,'en':{},'forms':[],'form':'','name':''} for p in ['cat']+pals},'buddy':'cat','bag':{},'tank':[{'f':'carp','kg':1,'at':1}],**k}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'));errs=[]
  def page(g,**o):
    x=b.new_context(viewport={'width':1200,'height':1000},**o);x.add_init_script("localStorage['dlk-game']||=JSON.stringify(Object.assign("+json.dumps(g)+",{fed:Date.now()}))")
    c=x.new_page();c.on('pageerror',lambda e:errs.append(str(e)));c.clock.install(time='2026-12-25T10:00:00');c.goto(U,wait_until='commit');c.wait_for_selector('#txt .c');c.click('[data-go=home]');return c
  def until(c,f,t=2500):
    for _ in range(t):
      c.clock.run_for(400)
      if f():return True
    return False
  NOW="[...document.querySelectorAll('[data-pet]')].map(e=>e.dataset.pet)"
  # 朋友平常在自己家，要用按鈕叫來
  def come(c,*ks):
    for _ in range(80):
      if set(ks)<=set(c.evaluate(NOW)):return
      if c.locator('#bell:not([disabled])').count():c.evaluate("document.getElementById('bell').click()")
      c.clock.run_for(4000)
    raise AssertionError(('叫不來',ks,c.evaluate(NOW)))
  # 坐墊
  c=page(game({'cushion':[30,0]}))
  on=lambda:(lambda q,i:q['low'] and abs(q['x']-i['x'])<8 and q['y']<i['y'])(c.evaluate(P,'cat'),c.evaluate(I,'cushion'))
  ok('貓睡在坐墊正上方',until(c,on),c.evaluate(P,'cat'))
  a=c.evaluate(P,'cat');bx=c.locator('[data-it=cushion]').bounding_box();gx,gy=bx['x']+6,bx['y']+bx['height']/2;c.mouse.move(gx,gy);c.mouse.down()
  for i in range(12):c.mouse.move(gx+i*28,gy)
  mid=c.evaluate(P,'cat');im=c.evaluate(I,'cushion');ok('拖到一半，貓跟坐墊一起動',mid['x']-a['x']>150 and abs(mid['x']-im['x'])<8,(a,mid,im));c.mouse.up()
  e=c.evaluate(P,'cat');i2=c.evaluate(I,'cushion');ok('放手後還睡在坐墊上，沒有被當成摸摸',abs(e['x']-i2['x'])<8 and e['low'] and c.evaluate("JSON.parse(localStorage['dlk-game']).room.cushion[0]")>40 and c.locator('#fx .heart').count()==0,(e,i2))
  ok('被搬走會說話',c.locator('#bub').count()==1);print('  ',c.inner_text('#bub'));c.screenshot(path='/tmp/r1.png')
  c.locator('[data-it=cushion]').dispatch_event('keydown',{'key':'ArrowLeft'});c.keyboard.press('Tab')
  c.click('[data-shop=item]');c.click('[data-buy=cushion]');ok('坐墊收起來，貓不會浮在空中',until(c,lambda:c.evaluate(P,'cat')['y']>=420,20));c.context.close()
  # 魚缸：貓撈魚
  c=page(game({'tank':[60,0]}))
  ok('貓趴在魚缸上緣伸手撈魚，魚會慌',until(c,lambda:c.evaluate(P,'cat')['dip'] and c.evaluate("!!document.querySelector('[data-it=tank].scare')")))
  q=c.evaluate(P,'cat');t=c.evaluate(I,'tank');ok('位置在魚缸上緣',abs(q['x']-t['x'])<25 and -140<q['y']-t['y']<-120,(q,t));c.wait_for_timeout(250);c.screenshot(path='/tmp/r2.png')
  c.locator('[data-pet=cat]').dispatch_event('click');ok('摸牠會抬頭，位置不變',c.evaluate(P,'cat')['y']==q['y'] and not c.evaluate(P,'cat')['dip'])
  def seen():
    q=c.evaluate(P,'cat');t=c.evaluate(I,'tank');return not q['walk'] and not q['face'] and abs(abs(q['x']-t['x'])-45)<4 and q['y']>t['y']
  ok('也會坐在魚缸前，背對著你看魚',until(c,seen,2500));c.screenshot(path='/tmp/r3.png');c.context.close()
  # 拎起來
  c=page(game({'cushion':[20,0],'tank':[60,0],'tower':[85,0]},['shiba','rabbit','capy']))
  HR="k=>[...document.querySelector(`[data-pet=${k}] .ani`).classList].find(x=>x.startsWith('a-h'))||''"
  rm=lambda:c.locator('#rsvg').bounding_box()
  def grab(k):
    come(c,k);c.evaluate("scrollTo(0,0)")
    for _ in range(80):
      bx=c.locator(f'[data-pet={k}]').bounding_box();x,y=bx['x']+bx['width']/2,bx['y']+bx['height']*.55
      if c.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-pet]')?.dataset.pet",[x,y])==k:break
      c.clock.run_for(700)
    c.mouse.move(x,y);c.mouse.down();c.mouse.move(x+8,y-14);c.mouse.move(x+14,y-30);c.clock.run_for(300)
  def to(rx,ry):
    r=rm();X,Y=r['x']+rx/1000*r['width'],r['y']+ry/490*r['height'];c.mouse.move(X,Y,steps=6);c.clock.run_for(900)
  grab('shiba');h=c.evaluate(HR,'shiba');ok('柴犬被拎起來會冒愛心',h=='a-hlove' and c.locator('[data-pet=shiba] .loveh').count()==3 and c.locator('[data-pet=shiba] .dg').count()==6,h)
  to(300,150);q=c.evaluate(P,'shiba');ok('被拎著時跟著手',abs(q['x']-300)<12,q);c.wait_for_timeout(200);c.screenshot(path='/tmp/r6.png')
  to(205,270);ok('靠近坐墊，坐墊會亮',c.evaluate("!!document.querySelector('[data-it=cushion].want')"));c.wait_for_timeout(200);c.screenshot(path='/tmp/r7.png');c.mouse.up();c.clock.run_for(2500)
  q=c.evaluate(P,'shiba');i=c.evaluate(I,'cushion');ok('放手就睡在坐墊上',abs(q['x']-i['x'])<8 and q['low'] and c.locator('.want').count()==0,(q,i));ok('拎起來不算摸摸',c.evaluate("JSON.parse(localStorage['dlk-game']).zoo.shiba.xp")==150)
  grab('rabbit');c.clock.run_for(4500);ok('兔子被拎會掙扎',c.evaluate(HR,'rabbit')=='a-hstruggle');to(850,60);ok('兔子上不去貓跳台，不會亮',c.evaluate("!document.querySelector('[data-it=tower].want')"));to(450,200);c.wait_for_timeout(200);c.screenshot(path='/tmp/r8.png');c.mouse.up();c.clock.run_for(2500)
  q=c.evaluate(P,'rabbit');ok('放在空地會落地、轉過去生悶氣',420<=q['y']<=475 and not q['face'] and c.inner_text('[data-who=rabbit] small').startswith('生氣'),q)
  grab('capy');ok('水豚放軟給你拎',c.evaluate(HR,'capy')=='a-hlimp');c.mouse.up();c.clock.run_for(1500)
  grab('cat');to(870,60);ok('貓可以放上貓跳台',c.evaluate("!!document.querySelector('[data-it=tower].want')"));c.mouse.up();c.clock.run_for(2500);q=c.evaluate(P,'cat');ok('貓坐在貓跳台上',q['y']<200,q)
  grab('cat');to(590,90);c.mouse.up();c.clock.run_for(2500);q=c.evaluate(P,'cat');ok('從跳台拎到魚缸上，馬上開始撈魚',q['dip'],q);c.wait_for_timeout(250);c.screenshot(path='/tmp/r9.png')
  grab('cat');c.evaluate("dispatchEvent(new Event('blur'))");c.clock.run_for(2000);c.mouse.up();q=c.evaluate(P,'cat');ok('拎到一半切換視窗，會放回地上',420<=q['y']<=475 and c.locator('.held').count()==0,q)
  c.locator('[data-pet=cat]').focus();x0=c.evaluate(P,'cat')['x'];c.keyboard.press('ArrowLeft' if x0>500 else 'ArrowRight');c.clock.run_for(9000);ok('鍵盤左右鍵也能帶牠去家具',c.evaluate(P,'cat')['x']!=x0);c.context.close()
  # 觸控：按住才拎，快速滑過照常捲動，輕點是摸摸
  c=page(game({'cushion':[20,0]}),has_touch=True,is_mobile=True);cd=c.context.new_cdp_session(c);T=lambda k,x=0,y=0:cd.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[] if k=='touchEnd' else [{'x':x,'y':y}]})
  c.evaluate("scrollTo(0,0)");bx=c.locator('[data-pet=cat]').bounding_box();x,y=bx['x']+bx['width']/2,bx['y']+bx['height']*.6
  T('touchStart',x,y);c.clock.run_for(300);ok('手指按住一下就拎起來',c.locator('[data-pet=cat].held').count()==1)
  for i in range(1,9):T('touchMove',x-i*4,y-i*14);c.clock.run_for(60)
  ok('拎著移動時頁面不會捲動',c.evaluate('scrollY')==0 and c.locator('[data-pet=cat].held').count()==1);T('touchEnd');c.clock.run_for(2500);ok('手指放開就放下',c.locator('.held').count()==0);c.context.close()
  # 個性：兔子三下就生氣，柴犬摸不煩；靜一下會和好
  c=page(game({'plant':[80,0]},['rabbit','shiba']));mood=lambda k:c.inner_text(f'[data-who={k}] small').split('，')[0];come(c,'rabbit','shiba')
  for _ in range(4):c.locator('[data-pet=rabbit]').dispatch_event('click');c.locator('[data-pet=shiba]').dispatch_event('click');c.clock.run_for(300)
  ok('兔子被摸太多會生氣，柴犬不會',mood('rabbit')=='生氣' and '生氣' not in mood('shiba'),(mood('rabbit'),mood('shiba')));c.click('[data-who=rabbit]');c.screenshot(path='/tmp/r4.png')
  c.clock.run_for(9000);c.locator('[data-pet=rabbit]').dispatch_event('click');ok('等牠靜一下再摸就和好了',mood('rabbit')=='開心',mood('rabbit'));c.context.close()
  # 八個小窩：點哪隻就到牠家，主人一定在，各跑四分鐘
  room={'cushion':[40,0],'yarn':[52,0],'plant':[94,0],'lamp':[6,0],'tank':[70,0],'shelf':[16,0],'record':[84,0],'tower':[30,0],'sofa':[52,0],'window':[50,36]};A=['rabbit','shiba','capy','chick','frog','pig','bird']
  X=[50,16,84,33,68];YI=json.loads(os.popen(f"cd {root} && node -e \"import('./js/yards.js').then(m=>console.log(JSON.stringify(m.YARD_ITEMS)))\"").read());full=dict(room)
  for k in A:
    for n0,id in enumerate(q for q in YI if YI[q]['s']==k):full[id]=[X[n0],30 if YI[id]['at']=='wall' else 0]
  c=page(game(full,A));said=set();used={}
  for k in ['cat']+A:
    c.evaluate("scrollTo(0,0)");c.click(f'[data-who={k}]');L=c.evaluate("[...document.querySelectorAll('[data-pet]')].map(e=>e.dataset.pet)")
    assert L==[k],('一開始只有主人在家',L)
    items=c.evaluate("[...document.querySelectorAll('[data-it]')].map(e=>e.dataset.it)");assert all((YI[i]['s'] if i in YI else 'cat')==k for i in items) and len(items)>=5,items
    seats=set()
    for r in range(200):
      c.clock.run_for(1200)
      if r in(5,12,90,120) and c.locator('#bell:not([disabled])').count():c.evaluate("document.getElementById('bell').click()")
      if r%4==0:
        L=c.evaluate(NOW);assert L.count(k)==1 and len(L)==len(set(L)) and len(L)<=(4 if k=='cat' else 3),L
        Q=[c.evaluate(P,z) for z in L];assert all((0<=q['x']<=1000 or q['walk']) and 40<=q['y']<=500 for q in Q),(k,Q)
        S=[(round(q['x']),round(q['y'])) for q in Q if not q['walk']];assert len(S)==len(set(S)),(k,S)
        h=Q[L.index(k)];
        if not h['walk']:seats.add((round(h['x']/12),round(h['y']/6)))
        if c.locator('#bub').count():said.add(c.inner_text('#bub'))
      if r==60:c.wait_for_timeout(120);c.locator('#room').screenshot(path=f'/tmp/s-{k}.png')
    used[k]=len(seats)
  ok('八個小窩各跑四分鐘：不出界、不搶位子、只擺自己的家具',all(v>=4 for v in used.values()),used);print('   說過',len(said),'句');ok('話很少重複',len(said)>60,len(said))
  c.evaluate("scrollTo(0,0)");c.click('[data-who=capy]');xp=c.evaluate("JSON.parse(localStorage['dlk-game']).zoo.capy.xp");c.click('[data-meal="1"]');ok('水豚吃柚子，不會叫牠吃魚',c.evaluate("JSON.parse(localStorage['dlk-game']).zoo.capy.xp")==xp+7 and c.locator('.serve').count()==1 and not c.is_visible('#pfeed'));c.wait_for_timeout(150);c.screenshot(path='/tmp/r10.png',full_page=True);c.context.close()
  g=game({'cushion':[30,0]});g['coin']=1000;c=page(g);ok('還沒解鎖的朋友看得到是什麼小窩',c.locator('[data-lock]').count()==7);c.click('[data-lock=capy]');c.wait_for_timeout(500);c.click('[data-buy=capy]');c.clock.run_for(500)
  ok('買了水豚，溫泉馬上開張',c.evaluate("document.getElementById('room').dataset.scene")=='capy' and c.locator('[data-it=onsen]').count()==1);c.context.close()
  c=page(game(room,A),reduced_motion='reduce');a=c.evaluate(P,'cat');c.clock.run_for(60000);ok('減少動態效果：不走動',c.evaluate(P,'cat')['x']==a['x']);c.context.close()
  # 串門子是隨機的：一開始只有主人，過一陣子才有人來，待幾分鐘就回家
  c=page(game({'cushion':[30,0],'sofa':[65,0]},['chick','rabbit','shiba']));ok('打開小窩時只有主人在',c.evaluate(NOW)==['cat'])
  log=[];alone=0;worst=0;pair=0
  for r in range(900):
    c.clock.run_for(1500);L=c.evaluate(NOW)
    if not log or log[-1][1]!=len(L):log.append((r,len(L)))
    Q={z:c.evaluate(P,z) for z in L} if r%3==0 else {}
    if len(Q)>1:
      q=Q['cat'];near=min(abs(q['x']-Q[o]['x']) for o in Q if o!='cat');alone=0 if near<130 or q['walk'] else alone+1;worst=max(worst,alone)
      low=[z for z in Q if Q[z]['low']];pair+=any(abs(abs(Q[a]['x']-Q[b]['x'])-50)<2 and abs(Q[a]['y']-Q[b]['y'])<3 for a in low for b in low if a<b)
    elif Q:alone=0
  T=[n for _,n in log];ok('朋友自己會來，也會自己回家',log[1][0]*1.5>=20 and max(T)>1 and T.count(1)>=2,log);ok('會兩隻窩在同一張床上',pair>0,pair);ok('有朋友在的時候，不會有誰一直落單',worst*4.5<240,worst*4.5);c.context.close()
  # 有人在睡的床，拎另一隻過去就一起窩
  c=page(game({'cushion':[30,0]},['chick']));come(c,'chick')
  def put(k,rx,ry):
    c.evaluate("scrollTo(0,0)")
    for _ in range(80):
      bx=c.locator(f'[data-pet={k}]').bounding_box();x,y=bx['x']+bx['width']/2,bx['y']+bx['height']*.55
      if c.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-pet]')?.dataset.pet",[x,y])==k:break
      c.clock.run_for(700)
    c.mouse.move(x,y);c.mouse.down();c.mouse.move(x+8,y-14);c.mouse.move(x+14,y-30);c.clock.run_for(300)
    r=c.locator('#rsvg').bounding_box();c.mouse.move(r['x']+rx/1000*r['width'],r['y']+ry/490*r['height'],steps=6);c.clock.run_for(400);c.mouse.up();c.clock.run_for(2000)
  put('cat',300,280);a=c.evaluate(P,'cat')
  put('chick',330,280);a=c.evaluate(P,'cat');q=c.evaluate(P,'chick');ok('拎小雞到貓睡的坐墊，兩隻一起睡，貓不會被趕走',a['low'] and q['low'] and abs(abs(q['x']-a['x'])-50)<2,(a,q));c.wait_for_timeout(200);c.locator('#room').screenshot(path='/tmp/r11.png');c.context.close()
  # 舊規則卡住的變身，打開小窩就補上
  g=game({'cushion':[30,0]});g['zoo']['cat'].update(xp=400,en={'bolt':3,'star':3,'moon':3,'time':3,'wave':2,'leaf':3});c=page(g);c.clock.run_for(8000)
  ok('點心早就吃夠的墨墨，會馬上變身',c.is_visible('#evo') and '變成' in c.inner_text('#evot') and c.evaluate("JSON.parse(localStorage['dlk-game']).zoo.cat.forms.length")==1,c.inner_text('#evot'));c.context.close()
  ok('沒有程式錯誤',not errs,errs);print('共',n,'項通過')
