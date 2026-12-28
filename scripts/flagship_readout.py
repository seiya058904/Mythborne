"""Visible battle readouts and status collisions, separate from frame timing.
Reuse the isolated launch and staged actions in flagship_art. At each sample
let the browser update ResizeObserver bounds, then compare actual CSS pixels.
Rectangles are a review aid, not a judgement on glyph shape or legibility.
"""
import argparse
import json
from pathlib import Path

from flagship_art import enter, PREPARE
from v3_film import local_web, sync_playwright

INIT="""()=>{
  a.loop=()=>{};
  window.initial=structuredClone(a.save);
  window.stage=structuredClone(a.battleStage);
}"""
SAMPLE="""async ({profile,stride,shots,paced})=>{
 let d=run;
 const relay=profile==='relay', limit=relay?6:1, [id,kind]=profile.split('-');
 const next=()=>new Promise(requestAnimationFrame),dt=1/60;
 const settle=()=>{
   // Fixed-step fast-forward can cross a whole action in less than 16 ms
   // of wall time. Sample settled label visibility in this diagnostic.
   const hud=document.getElementById('battle-units-layer');
   for(const m of hud.getAnimations({subtree:true})){
     if(m instanceof CSSTransition && m.transitionProperty==='opacity')m.finish();
   }
 };
 const bounds=(el,role,uid,group)=>{
   if(!el||!el.textContent.trim()||!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return;
   let alpha=1;
   for(let node=el;node&&node!==document.body;node=node.parentElement){
     const s=getComputedStyle(node);
     alpha*=+s.opacity;
     if(alpha<.36||s.clipPath==='inset(50%)')return;
     if(node.id==='battle-units-layer'||node.id==='fx-text-layer')break;
   }
   const r=el.getBoundingClientRect();
   if(r.width<2||r.height<2)return;
   return {role,uid,group,text:el.innerText.replaceAll('\\n',' ').trim(),
      rect:[r.left,r.top,r.right,r.bottom].map(x=>+x.toFixed(2))};
 };
 const areas=(l,r)=>{
    const [x,y,X,Y]=l.rect,[i,j,I,J]=r.rect;
    return [Math.min(X,I)-Math.max(x,i),Math.min(Y,J)-Math.max(y,j)];
 };
 d.audit??={steps:0,samples:0,checks:0,actors:[],worst:{},maxLabels:0,flags:0,
    framesWithFlags:0,amountFrames:0,amountFlagFrames:0,amountHeights:{},
    byType:{},visible:{amounts:0,names:0,hp:0,status:0,phase:0}};
 const q=d.audit;
 while(d.tick<6500){
   if(paced){
     d.next=Math.max((d.next??performance.now())+1000*dt,performance.now());
     const ms=d.next-performance.now();
     if(ms>3)await new Promise(r=>setTimeout(r,ms-3));
     await next();
   }
   d.tick++;a.time+=dt;if(!a.choreo.hitstopTimer)a.portraitTime+=dt;
   a.updateState(dt,performance.now());
   if(paced)a.renderWebGL();
   const b=a.choreo.action;
   if(!b){if(q.actors.length===limit)break;continue;}
   if(b!==d.previous){
     if(q.actors.length===limit)break;
     if(!relay&&(b.cast.deityId!==id||b.cast.skillKind!==kind))continue;
     d.previous=b;q.actors.push([b.cast.casterUid,b.cast.skillKind,b.hits.length]);
   }
   q.steps++;
   if(d.tick%stride || !a.presentation.numbers.size)continue;
   await next();
   if(!paced)settle();
   const labels=[],plates=[];
   let line=0,amount=false,amountFlag=false;
   for(const n of a.presentation.numbers){
     line++;
     for(const el of n.element.children){
       const r=bounds(el,el.tagName,n.targetUid??n.element.dataset.target,line);
       // Both versions print the main amount in a bold child. The JS
       // reference n.digits exists only on the candidate.
       if(r&&el.tagName==='B'&&!n.minor&&/^[-+]?[0-9]+$/.test(el.dataset.face??el.textContent)){
          r.amount=amount=true;
          const height=Math.round(r.rect[3]-r.rect[1]);
          q.amountHeights[height]=(q.amountHeights[height]||0)+1;
          q.visible.amounts++;
       }
       if(r)labels.push(r);
     }
   }
   if(!labels.length)continue;
   q.samples++;q.maxLabels=Math.max(q.maxLabels,labels.length);
   for(const el of a.battleUnitDomMap.values()){
     for(const node of el.querySelectorAll('.bu-hp-num,.bu-legend b,.bu-statuses i,.bu-group strong,.bu-creation i,.bu-signs>span')){
       const role=node.matches('.bu-hp-num')?'hp':node.matches('b')?'name':'status';
       const r=bounds(node,role,el.dataset.uid,0);
       if(r)plates.push(r);
     }
   }
   // The scroll and phase strip can coexist while a wave is settling.
   // Only test their text. The painted roller and frame can overlap.
   for(const el of document.querySelectorAll('.phase-scroll small,.phase-scroll strong,.battle-edict small,.battle-edict strong')){
     const r=bounds(el,'banner','banner',-1);
     if(r)labels.push(r);
   }
   for(const el of document.querySelectorAll('#action-scroll .sum-name,#action-scroll .sum-value,#action-scroll .sum-notes')){
     const r=bounds(el,'scroll','scroll',0);
     if(r)plates.push(r);
   }
   q.visible.phase+=Number(labels.some(l=>l.role==='banner'));
   for(const r of plates)if(r.role!=='scroll')q.visible[r.role==='name'?'names':r.role]++;
   const cue=d.tick,who=b.cast.casterUid,flagsAtStart=q.flags;
   let save=false;
   const issue=(type,l,r,area)=>{
      if(l.amount||r?.amount)amountFlag=true;
      const key=[who,type,l.uid,l.role,r?.uid,r?.role].join('|');
      const record=q.worst[key];
      if(!record||record.area<area)q.worst[key]={cue,type,l,r,who,area,age:+(b.time-b.contactAt).toFixed(3)};
      q.flags++;
      q.byType[type]=(q.byType[type]||0)+1;
      if(!record&&shots>d.seen.size&&area>42)save=true;
   };
   for(let i=0;i<labels.length;i++){
     const l=labels[i];
     const [x,y,X,Y]=l.rect;
     if(x<-1||X>innerWidth+1||y<0||Y>innerHeight)issue('edge',l,null,Math.max(-x,X-innerWidth,-y,Y-innerHeight));
     for(let j=i+1;j<labels.length+plates.length;j++){
       const r=j<labels.length?labels[j]:plates[j-labels.length];
       if(l.group===r.group)continue;
       q.checks++;
       const [w,h]=areas(l,r);
       if(w>3&&h>2&&w*h>=14)issue(r.group?'floating':r.role,l,r,Math.round(w*h));
     }
   }
   if(amount)q.amountFrames++;
   if(amountFlag)q.amountFlagFrames++;
   if(q.flags!==flagsAtStart)q.framesWithFlags++;
   if(save){d.seen.add(cue);a.renderWebGL();return cue}
 }
 if(d.tick>=6500||q.actors.length!==limit||!q.samples)throw Error('Missed '+profile);
 return null;
}"""


def review(browser, url, out, size, speed, args):
    width,height=map(int,size.split('x'))
    mobile=width<1000
    p=browser.new_page(viewport=dict(width=width,height=height),is_mobile=mobile,has_touch=mobile,
                       device_scale_factor=2 if mobile else 1,locale='zh-CN')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.on('console',lambda m:errors.append(m.text[:160]) if m.type=='error' else None)
    click=enter(p,url,mobile,'high')
    p.evaluate(INIT)
    p.evaluate('speed=>{a.settings.battleSpeed=speed; a.sound.applySettings(a.settings); a.syncControls()}',speed)
    d={}
    profiles=args.profiles.split(',')
    for profile in sorted(profiles,key=lambda x:x!='relay'):
        p.evaluate(PREPARE,[profile,args.slot])
        if profile=='relay':
            click('#btn-execute-arena')
        else:
            # Replacing a rehearsal formation recreates the HUD. Give the
            # initial opacity transition a chance to finish before a fast hit.
            p.evaluate('()=>a.syncBattleOverlayPositions()')
            p.wait_for_function("""()=>[...a.battleUnitDomMap.values()]
                .filter(el=>+getComputedStyle(el).opacity>.9).length>=6""",timeout=5000)
        options=dict(profile=profile,stride=args.stride,shots=args.shots,paced=args.paced)
        while step:=p.evaluate(SAMPLE,options):
            p.screenshot(path=out/f'{size}-{speed}-{profile}-{step}.png',scale='css')
        result=p.evaluate('()=>({...run.audit,quality:a.gl.qualityTier,gl:a.gl.gl.getError()})')
        assert not errors and result['quality']=='high' and not result['gl'],errors
        d[profile]=result
        print(size,speed,profile,result['samples'],result['flags'],len(result['worst']),flush=True)
    info=p.evaluate("""()=>({build:document.querySelector('script[src]').src.split('/').pop(),gpu:a.gl.gpuRenderer})""")
    p.close()
    return dict(**info,browser=browser.version,errors=errors,results=d,stride=args.stride,slot=args.slot,speed=speed,size=size,
                visibility='paced' if args.paced else 'settled')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('web',type=Path)
    parser.add_argument('out',type=Path)
    parser.add_argument('--profiles',default='relay,guanyin-exclusive-revive,sun_wukong-basic-block,leizhenzi-ultimate-breach,'
                        'hong_haier-ultimate-shatter,tongtian-ultimate-shatter')
    parser.add_argument('--sizes',default='320x568,390x844,480x390,568x320,844x390,768x640,1024x768,1440x810')
    parser.add_argument('--speeds',default='1,2')
    parser.add_argument('--slot',type=int,choices=range(6),default=1)
    parser.add_argument('--stride',type=int,default=4)
    parser.add_argument('--shots',type=int,default=2)
    parser.add_argument('--paced',action='store_true',help='Render every step at approximately 60 Hz with real CSS transitions')
    args=parser.parse_args()
    if args.stride<1 or not set(args.speeds.split(','))<={'1','2'}:
        parser.error('Use a positive stride and speeds 1,2. Turbo skips all animation frames.')
    args.out.mkdir(parents=True,exist_ok=True)
    with local_web(args.web.resolve()) as site,sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
        for size in args.sizes.split(','):
            for speed in map(int,args.speeds.split(',')):
                dest=args.out/f'{size}-{speed}.json'
                data=review(browser,site,args.out,size,speed,args)
                dest.write_text(json.dumps(data,indent=2,ensure_ascii=False),encoding='utf8')
        browser.close()


if __name__=='__main__':
    main()
