import http.server,threading,functools,sys,os
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=s.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{s.server_port}/index.html';K="document.querySelector('.k.n[data-k]:not([data-k^=Shift])')?.dataset.k+(document.querySelector('.k.n[data-k^=Shift]')?'+':'')"
G="JSON.parse(localStorage['dlk-game'])"
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--autoplay-policy=no-user-gesture-required']);x=b.new_context(viewport={'width':1200,'height':900},color_scheme='light');c=x.new_page();errs=[]
  c.on('pageerror',lambda e:errs.append(str(e)));c.clock.install(time='2026-12-24T14:00:00+08:00');c.goto(U,wait_until='commit');c.wait_for_selector('#txt .c',timeout=15000);c.clock.run_for(9000)
  assert c.evaluate('hi.open');c.screenshot(path='/tmp/c0.png');c.fill('#hiname','小黑');c.click('[data-hc=ginger]');c.click('[data-lv=road]');assert c.inner_text('#ti').startswith('第 1 關') and c.evaluate("JSON.parse(localStorage['dlk-game']).name")=='小黑'
  g0=c.evaluate(G);print('新手禮',g0['coin'],g0['bait'])
  def typ():
    n=0
    while c.evaluate("document.getElementById('res').hidden") and n<900:
      k=c.evaluate(K);n+=1;c.clock.run_for(120);c.keyboard.press(('Shift+' if k.endswith('+') else '')+k.replace('+',''))
  c.wait_for_timeout(200);c.screenshot(path='/tmp/c1.png');typ();assert c.evaluate(G)['path']['zh'][0]==3;c.screenshot(path='/tmp/c2.png',full_page=True);c.click('#nx');assert c.inner_text('#ti').startswith('第 2 關');c.click('[data-mode=text]')
  typ();print(c.inner_text('#res').replace('\n',' ')[:90]);print('錢',c.evaluate(G)['coin']);c.screenshot(path='/tmp/b1.png')
  c.select_option('#mins','3');typ_ct=0
  for _ in range(14):
    if not c.evaluate("document.getElementById('res').hidden"):break
    t=c.inner_text('#ti');typ()
  print('計時練習',c.inner_text('#res').replace('\n',' ')[:120])
  c.click('[data-go=focus]');c.fill('#tfocus','25');c.click('[data-amb=rain]');c.click('#fgo');c.clock.run_for(5000);c.screenshot(path='/tmp/b2.png',full_page=True);print('倒數',c.inner_text('#ft'),c.title())
  c.click('[data-go=fish]');print('專心中',c.inner_text('#cast'),c.is_disabled('#cast'));b0=c.evaluate(G)
  c.reload(wait_until='commit');c.wait_for_timeout(800);c.clock.run_for(1000);print('重整後',c.inner_text('#pill'));c.clock.fast_forward(26*60*1000);c.clock.run_for(600);g=c.evaluate(G);evo=c.evaluate("document.getElementById('evo').open");c.clock.run_for(3000);c.wait_for_timeout(300);assert c.evaluate("evo.open&&evo.classList.contains('post')"),c.inner_text('#evot');c.screenshot(path='/tmp/c3.png');c.click('#evoc');assert len(g['cards'])==1;print('番茄完成',g['coin']-b0['coin'],g['bait']-b0['bait'],c.inner_text('#toast').replace('\n','|'));assert g['coin']-b0['coin'] in(25,40) and sum(g['bag'].values())>sum(b0['bag'].values()) and g['bait']-b0['bait']==3
  c.click('[data-go=fish]');got=0
  for a in range(12):
    if got>=3:break
    c.click('#cast')
    for _ in range(90):
      c.clock.run_for(100)
      if '拉' in c.inner_text('#cast'):break
    c.keyboard.press('Space')
    if a==0:c.screenshot(path='/tmp/b3.png')
    for _ in range(600):
      if c.inner_text('#cast')!='收線':break
      ok=c.evaluate("(()=>{const p=parseFloat(rpin.style.left),z=parseFloat(rzone.style.left),w=parseFloat(rzone.style.width);return p>z+2&&p<z+w-3})()")
      if ok:c.keyboard.press('Space')
      c.clock.run_for(17)
    if '再拋' in c.inner_text('#cast'):got+=1;print('釣到',c.inner_text('#fmsg'))
  c.screenshot(path='/tmp/b4.png',full_page=True);print('圖鑑',c.inner_text('#dexn'))
  c.evaluate("(()=>{const s=JSON.parse(localStorage['dlk-game']);s.coin=9000;s.t=Date.now()+1e6;s.bag={bolt:3,star:30,moon:1};s.tank=[{f:'carp',kg:3},{f:'moon',kg:.3},{f:'tilapia',kg:1}];localStorage['dlk-game']=JSON.stringify(s)})()");c.reload(wait_until='commit');c.wait_for_timeout(700);c.click('[data-go=home]')
  c.click('[data-shop=item]')
  for k in ['cushion','plant','lamp','tank','shelf','record','tower','frame','lights','clock']:c.click(f'[data-buy={k}]')
  c.click('[data-shop=pal]')
  for k in ['capy','shiba','frog','bird','chick','pig','rabbit']:c.click(f'[data-buy={k}]')
  for k,v in {'shelf':[8,0],'lamp':[17,0],'cushion':[42,0],'tank':[62,0],'record':[76,0],'plant':[88,0],'tower':[28,0],'window':[50,36],'frame':[73,30],'lights':[24,16],'clock':[88,28]}.items():
    pass
  c.evaluate('scrollTo(0,0)');c.click('[data-who=cat]');bx=c.locator('[data-it=plant]').bounding_box();r0=c.evaluate(G)['room']['plant'];c.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']-6);c.mouse.down();c.mouse.move(1000,400,steps=4);c.mouse.up();print('拖曳',r0,c.evaluate(G)['room']['plant']);assert r0!=c.evaluate(G)['room']['plant']
  z=lambda k='cat':c.evaluate(G)['zoo'][k]
  close=lambda:(c.clock.run_for(2500),c.click('#evoc') if c.evaluate("evo.open") else None)
  c.click('[data-who=cat]');l=z()['xp'];c.locator('[data-pet=cat]').dispatch_event('click');print('摸貓',z()['xp']-l);assert z()['xp']-l==1;close()
  c.click('#pfeed');print('餵魚',len(c.evaluate(G)['tank']),z()['xp']);close()
  c.evaluate("(()=>{const s=JSON.parse(localStorage['dlk-game']);s.zoo.cat.xp=36;s.zoo.cat.en={};s.t+=9;localStorage['dlk-game']=JSON.stringify(s)})()");c.reload(wait_until='commit');c.wait_for_timeout(700);c.click('[data-go=home]');c.click('[data-who=cat]')
  c.click('[data-snack=star]');c.clock.run_for(1200);assert '少年' in c.inner_text('#evot'),c.inner_text('#evot');c.wait_for_timeout(2300);c.screenshot(path='/tmp/b6.png');close()
  seen=[]
  for _ in range(16):
    c.click('[data-snack=star]');c.clock.run_for(1500)
    while c.evaluate("evo.open"):
      seen.append(c.inner_text('#evot'));
      if '星喵' in seen[-1]:c.wait_for_timeout(2300);c.screenshot(path='/tmp/b7.png')
      c.click('#evoc');c.clock.run_for(500)
  print(seen);assert any('大人' in t for t in seen) and any('星喵' in t for t in seen) and z()['form']=='star'
  c.click('[data-form=""]');assert z()['form']=='';c.click('[data-form=star]')
  c.click('[data-who=capy]');c.click('[data-buddy=capy]');assert c.evaluate(G)['buddy']=='capy';c.click('[data-go=type]');c.wait_for_timeout(200);c.screenshot(path='/tmp/b8.png');c.click('[data-go=focus]');c.wait_for_timeout(200);c.screenshot(path='/tmp/b9.png')
  c.click('[data-go=home]');c.click('[data-who=cat]');c.click('[data-buddy=cat]')
  res=c.evaluate("(async()=>{const ac=new AudioContext();const o=[];for(const f of ['cat1','cat2','cat3','cat4','cat5','shiba1','shiba2','shiba3','peep1','peep2','peep3','peep4','pig1','pig2','bird1','bird2','frog1']){const r=await fetch('./audio/'+f+'.mp3');const b=await ac.decodeAudioData(await r.arrayBuffer());o.push(b.duration)}return o})()");print('音檔秒數',[round(v,2) for v in res]);assert len(res)==17 and min(res)>.1
  c.evaluate("(()=>{const s=JSON.parse(localStorage['dlk-game']);Object.assign(s.room,{shelf:[7,0],lamp:[16,0],tower:[27,0],cushion:[43,0],tank:[60,0],record:[76,0],plant:[90,0],window:[50,38],frame:[72,34],lights:[24,18],clock:[88,30]});s.t+=9;localStorage['dlk-game']=JSON.stringify(s)})()");c.reload(wait_until='commit');c.wait_for_timeout(700);c.click('[data-go=home]');c.clock.run_for(300);c.screenshot(path='/tmp/b5.png',full_page=True)
  x2=b.new_context(viewport={'width':390,'height':844},color_scheme='dark',has_touch=True);m=x2.new_page();m.on('pageerror',lambda e:errs.append('m '+str(e)));m.goto(U,wait_until='commit');m.wait_for_timeout(2000);m.screenshot(path='/tmp/c4.png');m.click('[data-lv=text]')
  for i,t in enumerate(['type','focus','fish','home']):
    m.click(f'[data-go={t}]');m.wait_for_timeout(300);o=m.evaluate('document.documentElement.scrollWidth-innerWidth');print(t,'overflow',o);assert o<=0;m.wait_for_timeout(1500);m.screenshot(path=f'/tmp/m{i}.png',full_page=t=='home')
  print('錯誤',errs);assert not errs and got>=1;b.close()
