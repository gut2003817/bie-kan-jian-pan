# 限時測驗：時間到馬上停、數字正確、長文打不完、輸入法模式、提前結束
import http.server,threading,functools,json,os
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
n=0
def ok(name,c,info=''):
  global n;assert c,f'{name} {info}';n+=1;print('通過',name)
# 照畫面上亮的鍵打 N 個字；bad 是第幾個字先按錯一次
TYPE="""([N,bad])=>{const t=document.getElementById('txt'),cur=()=>+(t.querySelector('.c')?.dataset.i??-1);const K=(c,s)=>document.getElementById('desk').dispatchEvent(new KeyboardEvent('keydown',{code:c,key:'x',shiftKey:s,bubbles:true,cancelable:true}));
 const from=cur();let g=0;while(cur()<from+N&&g++<N*8){const e=[...document.querySelectorAll('.k.n')],sh=e.some(x=>/^Shift/.test(x.dataset.k)),k=e.find(x=>!/^Shift/.test(x.dataset.k));if(!k)break;if(bad.includes(cur()-from)){bad=bad.filter(b=>b!==cur()-from);K(k.dataset.k==='KeyQ'?'KeyP':'KeyQ',false)}K(k.dataset.k,sh)}return cur()-from}"""
nums=lambda p:[int(x.split('\n')[1].split()[0].rstrip('字%個WPM')) if '\n' in x else x for x in p.evaluate("[...document.querySelectorAll('#res .n')].map(e=>e.querySelector('em').textContent+'\\n'+e.childNodes[1].textContent)")]
with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'));errs=[]
  def page(cfg,**o):
    x=b.new_context(viewport={'width':1100,'height':900},**o);x.add_init_script("localStorage['dlk-game']||=JSON.stringify({v:1,t:1,coin:0,bait:0,gift:true,own:['window'],room:{},pals:[]});localStorage['dlk-cfg']||="+json.dumps(json.dumps(cfg)))
    p=x.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.clock.install(time='2026-12-25T15:00:00');p.goto(f'http://127.0.0.1:{srv.server_port}/index.html',wait_until='commit');p.wait_for_selector('#txt .c');return p
  runs=lambda p:json.loads(p.evaluate("localStorage['dlk-runs']||'[]'"))
  p=page({'lang':'zh','mode':'text','hint':2});p.click('[data-mode=timed]');p.click('[data-tmin="1"]')
  T=p.locator('#pick option:not([disabled])').all_inner_texts();ok('選得到三篇長文和短文連打，每日文章排最前面',[t for t in T if '　' not in t]==['貓的值班日誌','不看鍵盤這件事','慢四分鐘的車站','短文連打'],T)
  ok('還沒養的動物看得到、選不到',p.locator('#pick option[disabled]').count()==7 and '養了小雞就能看' in p.locator('#pick').inner_text())
  POS="()=>[document.getElementById('txt').getBoundingClientRect().left,...[...document.querySelectorAll('#txt [data-i]')].slice(0,60).map(e=>e.getBoundingClientRect().left)]"
  for lang in('en','zh'):
    p.click(f'[data-lang={lang}]');p.wait_for_timeout(300);z=p.evaluate(POS);far=0
    for _ in range(30):
      p.evaluate(TYPE,[1,[]]);p.wait_for_timeout(40);far=max([far]+[abs(a-b) for a,b in zip(z,p.evaluate(POS))])
    ok(f'打字時文章不會左右晃（{lang}）',far<.5 and p.evaluate("getComputedStyle(document.getElementById('txt')).animationName")=='none',far)
    # 樣式撞名過兩次：一次讓文章搖晃，一次把英文排成一欄一欄
    w=p.evaluate("()=>{const t=document.getElementById('txt'),s=getComputedStyle(t),a=[...t.querySelectorAll('[data-i]')].slice(0,12).map(e=>e.getBoundingClientRect());let g=0;for(let i=1;i<a.length;i++)if(Math.abs(a[i].top-a[i-1].top)<5)g=Math.max(g,a[i].left-a[i-1].right);return[s.display,s.animationName,g]}")
    ok(f'文字一個接一個排，沒有被別的樣式影響（{lang}）',w[0]=='block' and w[1]=='none' and w[2]<2,w)
    p.keyboard.press('Escape');p.click('[data-mode=timed]')
  p.clock.run_for(30000);ok('還沒按鍵之前不計時','1 分鐘' in p.inner_text('#ti') and p.is_hidden('#stop'))
  p.evaluate(TYPE,[40,[3,10,11]]);p.clock.run_for(30000);p.evaluate(TYPE,[20,[]]);ok('進行中看得到剩餘時間和字數','剩 0:30' in p.inner_text('#ti') or '剩 00:30' in p.inner_text('#ti'),p.inner_text('#ti'));p.clock.run_for(400);print('  ',p.inner_text('#live'));p.screenshot(path='/tmp/t1.png')
  p.clock.run_for(24000);p.evaluate(TYPE,[2,[]]);p.clock.run_for(6000);ok('時間到馬上停，字打到一半也不等',p.is_visible('#res'))
  ok('打了 62 字、打對 59 字、每分鐘 62 字、準確率 95%',nums(p)==[62,59,62,95],nums(p))
  p.keyboard.press('Space');p.keyboard.press('Enter');ok('剛結束還在打字，不會誤觸按鈕',p.is_visible('#res'));p.wait_for_timeout(200);p.screenshot(path='/tmp/t2.png',full_page=True)
  r=runs(p)[-1];ok('紀錄有存',(r['m'],r['tm'],r['n'],r['ok'],r['ms'])==('timed',1,62,59,60000),r)
  p.clock.run_for(2000);p.keyboard.press('Enter');ok('兩秒後 Enter 再測一次',p.is_hidden('#res') and '1 分鐘' in p.inner_text('#ti'))
  p.evaluate(TYPE,[70,[]]);p.clock.run_for(61000);ok('第二次會跟上次比','新紀錄' in p.inner_text('#res') and '11' in p.inner_text('#res'),p.inner_text('#res')[:120])
  p.clock.run_for(2000);p.click('#nx');p.evaluate(TYPE,[30,[]]);p.clock.run_for(20000);p.click('#stop');ok('提前結束有結果但不列入紀錄','不列入紀錄' in p.inner_text('#res') and runs(p)[-1]['tm']==0);p.context.close()
  # 動物的文章：養了才解鎖
  p=page({'lang':'zh','mode':'timed','hint':2,'tmin':1});p.evaluate("()=>{const g=JSON.parse(localStorage['dlk-game']);g.pals=['frog'];localStorage['dlk-game']=JSON.stringify(g)}");p.reload(wait_until='commit');p.wait_for_selector('#txt .c')
  p.select_option('#pick','frog');ok('養了青蛙，就能打青蛙的文章','池塘氣象台' in p.inner_text('#ti') and p.inner_text('#txt').startswith('這裡是池塘氣象台') and p.is_hidden('#credit'),p.inner_text('#ti'))
  p.click('[data-lang=en]');p.select_option('#pick','frog');ok('英文版也有',p.text_content('#txt').startswith('This is Pond Weather'));p.reload(wait_until='commit');p.wait_for_selector('#txt .c');ok('重新整理後還記得選哪一篇','Pond' in p.inner_text('#ti'));p.context.close()
  # 舊設定用數字記第幾篇
  p=page({'lang':'zh','mode':'timed','hint':2,'tmin':1,'tm':{'zh':1,'en':0}});ok('6.1 的選擇照用','不看鍵盤這件事' in p.inner_text('#ti'),p.inner_text('#ti'));p.context.close()
  # 每日文章：正常的顯示出處；被竄改的整篇不出現，也不會執行
  ZT='研究團隊在海邊觀察了三年，發現海龜每年都會回到同一片沙灘。'*20
  good={'src':'sinica','t':'海龜回家','by':'','date':'2026-12-24','url':'https://www.sinica.edu.tw/a','x':ZT}
  def news(items):
    x=b.new_context(viewport={'width':1100,'height':900});x.add_init_script("localStorage['dlk-game']||=JSON.stringify({v:1,t:1,coin:0,bait:0,gift:true,own:['window'],room:{},pals:[]});localStorage['dlk-cfg']||="+json.dumps(json.dumps({'lang':'zh','mode':'timed','hint':2,'tmin':1})))
    x.route('**/daily/latest.json',lambda r:r.fulfill(status=200,content_type='application/json',body=json.dumps(items)))
    q=x.new_page();q.on('pageerror',lambda e:errs.append(str(e)));q.goto(f'http://127.0.0.1:{srv.server_port}/index.html');q.wait_for_selector('#txt .c');q.wait_for_timeout(500);return q
  p=news([{'d':'2026-12-25','zh':good,'en':None}]);p.select_option('#pick','n2026-12-25')
  ok('每日文章有出處、原文連結和授權','中央研究院' in p.inner_text('#credit') and p.locator('#credit a').count()==2 and p.locator('#credit a').first.get_attribute('href')=='https://www.sinica.edu.tw/a' and 'noopener' in p.locator('#credit a').first.get_attribute('rel'),p.inner_text('#credit'))
  p.click('[data-mode=text]');ok('換到別的練習，出處就收起來',p.is_hidden('#credit'));p.context.close()
  X='<img src=x onerror="window.pwn=1">'
  p=news([{'d':'2026-12-25','zh':{**good,'t':X}},{'d':'2026-12-24','zh':{**good,'url':'javascript:window.pwn=1'}},{'d':'2026-12-23','zh':{**good,'x':ZT+X}},{'d':X,'zh':good},{'d':'2026-12-21','zh':{**good,'t':'海龜"&amp;\'回家'}}])
  o=[t for t in p.locator('#pick option').all_inner_texts() if '　' in t];ok('被竄改的文章不出現，也不會執行',len(o)==1 and o[0].startswith('12/21') and '&amp;' in o[0] and p.evaluate("window.pwn")==None and p.locator('#pick img,#desk img').count()==0,o);p.context.close()
  # 十分鐘：打到超過一篇還有字
  p=page({'lang':'zh','mode':'timed','hint':2,'tmin':10});box=p.locator('#txt').bounding_box()
  for _ in range(9):p.evaluate(TYPE,[300,[]]);p.clock.run_for(65000)
  L=p.evaluate("[...document.querySelectorAll('#txt [data-i]')].length");i=int(p.get_attribute('#txt .c','data-i'));ok('打了 2700 字，後面還有至少 150 字',i==2700 and L-i>=150,(i,L))
  t=p.locator('#txt').bounding_box()
  for _ in range(40):  # 平滑捲動要一點時間，機器慢時更久
    c=p.locator('#txt .c').bounding_box()
    if t['y']<=c['y'] and c['y']+c['height']<=t['y']+t['height']:break
    p.wait_for_timeout(100)
  ok('現在這行一直看得到，版面不會越長越高',t['y']<=c['y'] and c['y']+c['height']<=t['y']+t['height'] and abs(t['height']-box['height'])<2,(c,t));p.screenshot(path='/tmp/t3.png')
  p.clock.run_for(20000);ok('十分鐘到才停',p.is_visible('#res') and nums(p)[0]==2700 and nums(p)[2]==270,nums(p));ok('每分鐘的長條圖有十根',p.locator('.pace i').count()==10)
  g=json.loads(p.evaluate("localStorage['dlk-game']"));ok('獎勵有上限',0<g['coin']<=520 and g['bait']<=5,(g['coin'],g['bait']));p.wait_for_timeout(200);p.screenshot(path='/tmp/t4.png',full_page=True);p.context.close()
  # 英文
  p=page({'lang':'en','mode':'timed','hint':2,'tmin':1});s=p.evaluate("[...document.querySelectorAll('#txt [data-i]')].slice(0,60).map(e=>e.textContent).join('')");k=s.index(' ',40);p.evaluate(TYPE,[k,[1]]);p.clock.run_for(61000);w=len(s[:k].split());ok('英文算單字，錯一個字母那個單字就不算對',nums(p)[:3]==[w,w-1,round(k/5)],(nums(p),w,k));p.context.close()
  # 輸入法：中間少打一個字，不會後面全部算錯
  p=page({'lang':'zh','mode':'timed','hint':2,'tmin':1,'ime':True});t=p.evaluate("[...document.querySelectorAll('#txt [data-i]')].slice(0,50).map(e=>e.textContent).join('')");p.click('#ime');cd=p.context.new_cdp_session(p)
  cd.send('Input.insertText',{'text':t[:10]});p.clock.run_for(1000);cd.send('Input.insertText',{'text':t[11:40]});p.clock.run_for(61000);ok('輸入法少打一個字，其他還是算對',nums(p)[:2]==[39,39],nums(p));p.context.close()
  # 背景分頁、換模式
  p=page({'lang':'zh','mode':'timed','hint':2,'tmin':3});p.evaluate(TYPE,[10,[]]);p.clock.run_for(5000);p.click('[data-mode=text]');p.clock.run_for(200000);ok('中途換模式就取消，不會突然跳結果',p.is_hidden('#res') and not runs(p));p.context.close()
  p=page({'lang':'zh','mode':'timed','hint':2,'tmin':1,'mine':{'zh':'這是我自己貼的一小段文字。','en':''}},color_scheme='dark');p.select_option('#pick',label='我貼的文章');ok('也能選自己貼的文章，短的話後面會接長文',p.inner_text('#txt').startswith('這是我自己貼的') and p.locator('#txt [data-i]').count()>400);p.set_viewport_size({'width':390,'height':844});p.evaluate(TYPE,[45,[]]);p.wait_for_timeout(400);p.screenshot(path='/tmp/t5.png');ok('手機沒有左右捲動',p.evaluate('document.documentElement.scrollWidth-innerWidth')<=0);p.context.close()
  ok('沒有程式錯誤',not errs,errs);print('共',n,'項通過')
