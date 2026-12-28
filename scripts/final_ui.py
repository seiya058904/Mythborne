"""Production smoke via isolated Chrome. Run python -X utf8 scripts/final_ui.py [url] [flow ...]."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,statistics,time,hashlib
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4174/'
flows=sys.argv[2:] or ['fight','fresh','wide','tall','legacy','film']
out=Path('output/playwright/final-ui')/('release' if ':4174' in base else 'live' if 'github.io' in base else 'other')
out.mkdir(parents=True,exist_ok=True)
ready="window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open"
meter="""()=>{
window.a=__MYTHBORNE__;window.s=a.sound;
window.trace={frames:[],actions:[],rings:[],audio:[0,0],width:[],texts:[],tiers:[]};
let last,old,meters;
function frame(t){
 if(s.ctx?.state==='running'&&s.bgmGain&&s.sfxGain&&!meters){
   meters=[s.bgmGain,s.sfxGain].map(n=>{let m=s.ctx.createAnalyser();m.fftSize=256;n.connect(m);return m});
 }
 meters?.forEach((m,i)=>{let b=new Float32Array(256);m.getFloatTimeDomainData(b);for(let x of b)trace.audio[i]=Math.max(trace.audio[i],Math.abs(x))});
 if(a.screen==='battle'){
   if(last)trace.frames.push(t-last);
   last=t;
   let b=a.choreo?.action;
   if(b&&b!==old)trace.actions.push([b.cast.casterUid,b.cast.skillKind,b.hits.length,b.cast.skillName,b.hits.map(h=>[h.targetUid,h.amount,h.effective,h.shieldAbsorbed,!!h.isTrue])]);
   old=b;
   let p=document.querySelector('.battle-unit-ov.player .dao-wheel')?.parentElement;
   if(p){
     let n=p.querySelectorAll('i.lit').length;
     if(n!==trace.rings.at(-1)){
       trace.rings.push(n);trace.texts.push(p.innerText);trace.tiers.push([a.save.totalBattles,a.battleState.round,n]);
     }
   }
 }else last=0;
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}"""
def run(b,name):
 width,height=dict(tall=(390,844),wide=(844,390)).get(name,(1440,900))
 touch=width<1000
 ctx=b.new_context(viewport=dict(width=width,height=height),device_scale_factor=1,is_mobile=touch,has_touch=touch,locale='zh-CN')
 p=ctx.new_page()
 p.set_default_timeout(10000)
 r=dict(flow=name,url=base,viewport=[width,height],errors=[],layout=[],actions=[])
 p.on('pageerror',lambda e:r['errors'].append(str(e)))
 p.on('console',lambda m:r['errors'].append(m.text[:180]) if m.type=='error' else None)
 p.on('response',lambda x:r['errors'].append([x.status,x.url]) if x.status>=400 else None)
 p.on('requestfailed',lambda x:r['errors'].append([x.failure,x.url]) if x.failure!='net::ERR_ABORTED' else None)
 def hit(selector):
  l=p.locator(selector+':visible').first
  (l.tap if touch else l.click)()
  r['actions'].append(selector)
  p.wait_for_timeout(180)
 def snap(label):
  p.wait_for_timeout(250)
  p.screenshot(path=str(out/(name+'-'+label+'.png')))
  r['layout'].append([label,*p.evaluate('[document.documentElement.scrollWidth,innerWidth,document.documentElement.scrollHeight,innerHeight]')])
 def save():
  return p.evaluate('a.save')
 def start():
  p.goto(base,wait_until='domcontentloaded')
  p.wait_for_function(ready)
  p.evaluate(meter)
 def report():
  t=p.evaluate("({ ...trace,gl:a.gl.gl.getError(), bgm:s.getBgmMode(),tracks:s.bgmBuffers.size,fx:s.buffers.size,ctx:s.ctx?.state, screen:a.screen})")
  frames=sorted(t.pop('frames'))
  if frames:t['timings']=[len(frames),round(statistics.median(frames),1),round(frames[int(.95*len(frames))],1),round(max(frames)),sum(f>100 for f in frames)]
  r['trace']=t
  print(name,'trace',t.get('timings'),t['audio'],t['rings'],len(t['actions']),flush=True)
 def manage():
  hit('[data-open-modal=settings]')
  hit('[data-manage]')
 def restore(idx,source):
  assert '空白存档' in p.locator('.profile').nth(idx).inner_text()
  with p.expect_file_chooser() as ch:hit('[data-import="'+str(idx)+'"]')
  ch.value.set_files(source)
  hit('[data-accept]')
  p.wait_for_function('i=>__MYTHBORNE__.save.slotIndex===i',arg=idx)
  p.evaluate("window.a=__MYTHBORNE__;true")
 try:
  init="if(!localStorage.getItem('mythborne_settings_v1'))localStorage.setItem('mythborne_settings_v1',JSON.stringify({autoPlayCards:true,battleSpeed:3,quality:'high',skipUltCutscene:false,reducedMotion:false,muted:false}));"
  if name in ('fight','film','cycle','peak','falls','drop'):
   fixture=json.loads(Path('output/balance/rehearsal.json').read_text('utf8'))
   if name in ('falls','peak'):fixture['endlessFloor']=251 if name=='peak' else 407
   if name=='drop':
    fixture.update(formation=['nezha','hongjun','wen_zhong','leizhenzi','kunpeng','hou_yi'],endlessFloor=131,equippedTreasures=[None]*4,deckScrolls=[])
   init+="if(!localStorage.getItem('mythborne_save_v1_slot_0'))localStorage.setItem('mythborne_save_v1_slot_0',"+json.dumps(json.dumps(fixture))+");"
  if name in ('film','drop'):init=init.replace('battleSpeed:3','battleSpeed:2').replace("quality:'high'","quality:'medium'")
  p.add_init_script(init)
  start()
  r['build']=p.evaluate("document.querySelector('script[src]').src")
  print('start',name,r['build'],flush=True)
  if name=='legacy':
   manage()
   fixture=Path('docs/Mythborne-V5-Endgame.json')
   restore(1,fixture)
   before=save()
   r['legacy']=[before['slotIndex'],len(before['roster']),before['formation'],before['totalBattles']]
   snap('legacy')
   manage()
   with p.expect_download() as dl:hit('[data-export="1"]')
   target=out/'export.json'
   dl.value.save_as(target)
   r['sha']=hashlib.sha256(target.read_bytes()).hexdigest()
   restore(2,target)
   after=save()
   r['identical']={k:before.get(k)==after.get(k) for k in ['formation','roster','treasures','deckScrolls','gold','jade','clearedStages','totalWins','totalBattles']}
   assert all(r['identical'].values())
   start()
   assert save()['slotIndex']==2 and save()['formation']==after['formation']
   snap('restored')
  else:
   hit('[data-nav=campaign]')
   snap('campaign')
   if name in ('wide','tall','fresh'):
    hit('[data-nav=roster]')
    hit('[data-candidate=nezha]')
    hit('.book-tabs [data-book-tab=grow]')
    snap('growth')
    before=save()
    hit('[data-purchase]')
    p.wait_for_function('v=>a.save.roster.nezha.level>v',arg=before['roster']['nezha']['level'])
    r['growth']=[before['gold'],save()['gold'],save()['roster']['nezha']['level']]
    if p.locator('[data-book=back]:visible').count():hit('[data-book=back]')
    hit('[data-nav=treasures]')
    hit('[data-candidate=fantian_yin]')
    hit('.book-tabs [data-book-tab=grow]')
    snap('treasure')
    if p.locator('[data-book=back]:visible').count():hit('[data-book=back]')
    hit('[data-nav=campaign]')
    hit('[data-camp-tab=deck]')
    hit('button[data-edit-scroll]')
    hit('[data-learn]')
    snap('scroll')
    hit('[data-plan=close-scroll]')
   if name in ('fight','film','cycle','peak','falls'):
    hit('#btn-auto-form')
    hit('[data-rec-mode=meta_top]')
    p.get_by_role('button',name='三锋破阵').first.click()
    snap('preset')
    hit('[data-plan=adopt]')
    r['adopted']=save()['formation']
    assert r['adopted']==['laojun','pangu','hongjun','yuanshi','tongtian','luohou']
   hit('#btn-launch-battle')
   p.wait_for_function("a.screen==='battle'")
   if name=='peak':
    p.wait_for_function('trace.rings.includes(5)||a.battleResult',timeout=25000)
    if not p.evaluate('!!a.battleResult'):hit('[data-set-speed="2"]')
   snap('combat')
   if name=='film':
    hit('#btn-war-room')
    snap('war')
    hit('[data-view-unit=p_2_hongjun]')
    r['inspect']=p.locator('.dossier-skills').inner_text()
    snap('skill')
    hit('[data-close-modal]')
   r['battles']=[]
   for n in range(5 if name in ('cycle','falls') else 2 if name=='fight' else 1):
    if n:
     hit('#btn-retry-battle')
     p.wait_for_function("a.screen==='battle'")
    if name=='drop':
     p.wait_for_function("trace.rings.some((n,i,z)=>n&&n<z[i-1])||a.battleResult",timeout=130000)
     snap('drop')
     if p.locator('[data-set-speed="3"]:visible').count():hit('[data-set-speed="3"]')
    if name in ('peak','film'):
     p.wait_for_function("trace.actions.some(b=>b[0].endsWith('hongjun')&&b[0].startsWith('p_')&&b[4].some(x=>x[4]))||a.battleResult",timeout=130000)
     if p.evaluate('!!a.choreo?.action'):p.wait_for_timeout(600)
     snap('peak')
     if p.locator('[data-set-speed="3"]:visible').count():hit('[data-set-speed="3"]')
    p.locator('.settlement').wait_for(timeout=130000)
    snap('result'+str(n))
    r['battles'].append(p.locator('.settlement').inner_text()[:165])
    print(name,r['battles'][-1][:40],flush=True)
   report()
   last=save()
   start()
   assert last['totalBattles']==save()['totalBattles']==len(r['battles'])
   assert last['formation']==save()['formation']
   if name not in ('fight','film','cycle','peak','falls','drop'):assert '1-1' in save()['clearedStages']
   r['persisted']=save()['totalBattles']
  assert not r['errors'],r['errors']
  r['passed']=True
 except Exception as e:
  r['failed']=str(e)[:550]
  try:
   print(name,'FAIL',r['failed'],r['actions'][-3:],p.locator('body').inner_text()[:100],flush=True)
   snap('failure')
   report()
  except Exception:pass
 finally:
  (out/(name+'.json')).write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding='utf8')
  ctx.close()
 return r.get('passed')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 results=[run(b,f) for f in flows]
 b.close()
 assert all(results),results
