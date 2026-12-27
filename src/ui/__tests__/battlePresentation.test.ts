import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GlEngine } from '../../render/glEngine';
import type { SettingsData } from '../../types';
import { BattlePresentation } from '../battlePresentation';

// The presentation layer places numbers without reading browser geometry.
class Mark {
  properties:Record<string,string>={};
  style = { left:'', top:'', transform:'', setProperty:(key:string,value:string)=>{this.properties[key]=value;} };
  className = '';
  classList = { toggle() {}, contains: (token: string) => this.className.split(/\s+/).includes(token) };
  dataset: Record<string, string> = {};
  textContent = '';
  children: Mark[] = [];
  constructor(readonly tag:string) {}
  append(child:Mark|string) {
    if (typeof child==='string') this.textContent+=child;
    else this.children.push(child);
  }
  querySelector(tag:string) { return this.children.find(c=>c.tag===tag); }
}

describe('shield contact callouts',()=>{
  beforeEach(()=>{vi.stubGlobal('document',{createElement:(tag:string)=>new Mark(tag)});});
  afterEach(()=>vi.unstubAllGlobals());
  it.each([1,2])('shows the second crit and the sum only on the second beat at speed %i',battleSpeed=>{
    const p=new BattlePresentation(),host=new Mark('div');
    const anchor={x:195,y:220},gl={width:390,height:844} as GlEngine;
    const settings={battleSpeed} as SettingsData;
    p.callout(host as unknown as HTMLElement,{...anchor,anchor,targetUid:'e',value:'-6565',
      cls:'ft-crit',text:'2084+暴4481 -6565',stroke:'ultimate',label:'2084+暴4481',
      openingImpact:{relative:.9,wound:.1},relative:2.4,
      revealAfter:.12,readUntil:2,strikes:[{amount:2084,crit:false},{amount:4481,crit:true}]},390,844);
    const [mark]=host.children;
    p.sync(null,gl,settings,.05);
    expect(mark.style).toHaveProperty('opacity','0');
    p.sync(null,gl,settings,.1);
    expect(mark.querySelector('b')?.textContent).toBe('-2084');
    expect(mark.className).not.toContain('ft-crit');
    expect(mark.dataset.grade).toBeUndefined();
    p.sync(null,gl,settings,.34);
    expect(mark.dataset.pair).toBe('sum');
    const flash=mark.properties['--strike-ray'];
    p.sync(null,gl,{...settings,battleSpeed:battleSpeed===1?2:1},0);
    expect(mark.properties['--strike-ray']).toBe(flash);
    expect(mark.dataset.grade).toBe('prism');
    expect(mark.className).toContain('ft-crit');
    expect(mark.querySelector('b')?.textContent).toBe('-6565');
    expect(mark.querySelector('span')?.textContent).toBe('2084+暴4481');
  });
  it('keeps a passive ward, intervening allies and the final heal on the correct card',()=>{
    const p=new BattlePresentation(),host=new Mark('div'),layer=host as unknown as HTMLElement;
    const grant=(targetUid:string,cls:string,value:string)=>{
      const anchor={x:targetUid==='left'?88:195,y:414};
      p.callout(layer,{...anchor,anchor,targetUid,cls,value,text:'',label:cls==='ft-heal'?'治疗':'护盾'},390,844);
    };
    grant('left','ft-heal','+8793');
    grant('centre','ft-shield','+2982');
    grant('left','ft-shield','+8192');
    grant('centre','ft-heal','+11145');
    for (const amount of [1571,8192,3071,3963,2365,4896]) grant('centre','ft-shield','+'+amount);
    const left=host.children[0],hero=host.children[2];
    expect(host.children).toHaveLength(3);
    expect(left.querySelector('small')?.textContent).toBe('护盾 +8192');
    expect(hero.querySelector('b')?.textContent).toBe('+11145');
    expect(hero.querySelector('small')?.textContent).toBe('盾×7 +27040');
    expect(hero.querySelector('small')?.style).toHaveProperty('opacity','0');
    p.sync(null,{width:390,height:844} as GlEngine,{battleSpeed:1} as SettingsData,.23);
    expect(hero.querySelector('small')?.style).toHaveProperty('opacity','1');
  });
  it('keeps repeated leading true damage separate from the direct subtotal',()=>{
    const p=new BattlePresentation(),host=new Mark('div'),layer=host as unknown as HTMLElement;
    const anchor={x:195,y:220},base={...anchor,anchor,unitSlot:anchor,targetUid:'e',text:''};
    for(const value of ['-23','-51']) p.callout(layer,{...base,cls:'ft-chain',label:'传导',value,trueDamage:true},390,844);
    expect(host.children).toHaveLength(1);
    expect(host.children[0].querySelector('b')?.textContent).toBe('-74');
    p.callout(layer,{...base,cls:'ft-heavy',value:'-903'},390,844);
    expect(host.children[1].querySelector('b')?.textContent).toBe('-903');
    expect(host.children[1].querySelector('small')?.textContent).toBe('传导 -74');
    expect(host.children[1].querySelector('small')?.dataset.true).toBe('1');
  });
  it('pins an incoming counter to a live life-steal instead of moving it to the next rank',()=>{
    const host=new Mark('div'),layer=host as unknown as HTMLElement;
    const p=new BattlePresentation();
    const anchor={x:201,y:478},base={...anchor,anchor,unitSlot:anchor,targetUid:'p_1',text:'',emphasis:'major' as const};
    p.callout(layer,{...base,cls:'ft-heal',value:'+19459'},1440,810);
    p.callout(layer,{...base,cls:'ft-adv',value:'-4924',label:'扶摇反击',reflected:true},1440,810);
    expect(host.children).toHaveLength(1);
    expect(host.children[0].querySelector('em')?.textContent).toBe('扶摇反击 -4924');
    expect(host.children[0].querySelector('b')?.textContent).toBe('+19459');
  });
  it('keeps a short back-row boon over its owner on a portrait board',()=>{
    const layer=new Mark('main');
    const p=new BattlePresentation();
    p.callout(layer as unknown as HTMLElement,{
      x:261,y:515,text:'蓄势·1',label:'蓄势·1',cls:'ft-buff',emphasis:'minor',targetUid:'rear',
      unitSlot:{x:195,y:575,midline:345}
    },390,844);
    expect(parseFloat(layer.children[0].style.left)).toBe(195);
    expect(parseFloat(layer.children[0].style.top)).toBeGreaterThan(535);
  });
  it('keeps the 320px paired receipt between the top seals and the HP number',()=>{
    const p=new BattlePresentation(),host=new Mark('div'),layer=host as unknown as HTMLElement;
    const anchor={x:67,y:289};
    const c={...anchor,anchor,unitSlot:{x:67,y:300,midline:258},targetUid:'p_0',text:'',emphasis:'major' as const};
    p.callout(layer,{...c,cls:'ft-heal',label:'治疗',value:'+19459'},320,568);
    p.callout(layer,{...c,cls:'ft-adv',label:'扶摇反击 · 破盾 2000',absorbed:2000,value:'-2924',reflected:true},320,568);
    const [gain]=host.children;
    expect(gain.querySelector('em')?.textContent).toBe('破盾2000 -2924');
    expect(gain.querySelector('span')?.dataset).toMatchObject({repeat:'疗'});
    expect(parseFloat(gain.style.top)-16).toBeGreaterThan(273);
    expect(parseFloat(gain.style.top)+16).toBeLessThan(308);
  });
  it('keeps a short portrait party summary below the rear status strip',()=>{
    const p=new BattlePresentation(),host=new Mark('div'),layer=host as unknown as HTMLElement;
    const anchor={x:160,y:340};
    p.callout(layer,{...anchor,anchor,captionTeam:'player',cls:'ft-buff',text:'6 人 · 攻击+22%',emphasis:'minor'},320,568);
    const y=parseFloat(host.children[0].style.top);
    expect(y).toBeGreaterThan(412);
    expect(y).toBeLessThan(450);
  });
  it.each([[320,568,187],[390,844,261]])('separates a blocked follow-up on a %i px row', (width,height,y)=>{
    const layer=new Mark('main');
    const p=new BattlePresentation();
    const anchor={ x:width/2, y };
    const c={ ...anchor, anchor, targetUid:'boss', text:'', emphasis:'major' as const };
    const board=layer as unknown as HTMLElement;
    p.callout(board, {...c,cls:'ft-heavy',value:'-7049',raiseOverWeapon:'cleave'},width,height);
    p.callout(board, {...c,cls:'ft-shield',label:'护盾吸收',value:'11207'},width,height);
    p.callout(board, {...c,cls:'ft-status',label:'绝技受阻',value:'',emphasis:'minor'},width,height);
    const [hit,guard]=layer.children;
    expect(hit.querySelector('small')?.textContent).toBe('绝技受阻');
    expect(guard.querySelector('b')?.textContent).toBe('11207');
    expect(guard.style.left).toBe(hit.style.left);
    expect(parseFloat(guard.style.top)).toBeLessThan(y-48);
  });
  it('leaves the next critical strike between a rising block and the boss HP plate',()=>{
    const p=new BattlePresentation();
    const layer=new Mark('main');
    const board=layer as unknown as HTMLElement;
    const c={x:195,targetUid:'boss',text:'',emphasis:'critical' as const};
    p.callout(board,{...c,y:234,cls:'ft-shield',label:'护盾吸收',value:'15088'},390,844);
    p.sync(null,{width:390,height:844} as GlEngine,{battleSpeed:1} as SettingsData,1.31);
    p.beginAction();
    p.callout(board,{...c,y:241,cls:'ft-crit',label:'暴击 · 破盾 2733',value:'-23205'},390,844);
    const [,blow]=layer.children;
    expect(blow.querySelector('span')?.textContent).toBe('暴击 · 破盾 2733');
    const centre=parseFloat(blow.style.top);
    // In this portrait layout the block rises to y=193. The impact scales
    // to about 60 px high on entry and the plate begins around y=294.
    expect(centre-30).toBeGreaterThan(193+25);
    expect(centre+30).toBeLessThan(294);
  });

  it('keeps non-turbo pinned callouts clear of the unit HP plate when unitSlot is provided (VIS-001)',()=>{
    const p=new BattlePresentation();
    const layer=new Mark('main');
    const board=layer as unknown as HTMLElement;
    const anchor={ x:195, y:305 };
    // Portrait 390x844 unit centered at (195, 240); plate sits around y=282..326.
    p.callout(board,{
      x:195, y:305, anchor, targetUid:'foe_0', cls:'ft-heavy', value:'-8420',
      text:'', emphasis:'major', unitSlot:{ x:195, y:240, midline:420 },
    },390,844);
    const [hit]=layer.children;
    expect(parseFloat(hit.style.top)).toBeLessThan(282);
  });

  it.each([['-9142',32.3],['-12708',30.1]] as const)('fits a 320px critical and its fire follow-up above the recoiling HP strip (%s)', (value,extent)=>{
    const p=new BattlePresentation();
    const layer=new Mark('main');
    const board=layer as unknown as HTMLElement;
    const anchor={x:160,y:184};
    const c={...anchor,anchor,targetUid:'enemy',unitSlot:{x:160,y:196,midline:243},text:'',stroke:'ultimate' as const};
    p.callout(board,{...c,cls:'ft-crit',label:'暴击',value,emphasis:'critical'},320,568);
    p.callout(board,{...c,cls:'ft-chain',label:'火尖追击',value:'-1667',emphasis:'minor'},320,568);
    const [stack]=layer.children;
    expect(stack.querySelector('small')?.textContent).toBe('火尖追击 -1667');
    // The 320x568 study measures the HP strip at 209. Five-digit criticals
    // use smaller type, so the two stacks have different half-heights.
    expect(parseFloat(stack.style.top)+extent).toBeLessThan(208);
    expect(parseFloat(stack.style.top)).toBeGreaterThan(168);
  });

  it('lets the ignited damage take over the fire mark within its own card',()=>{
    const p=new BattlePresentation();
    const layer=new Mark('main'),board=layer as unknown as HTMLElement;
    const anchor={x:195,y:241};
    const c={...anchor,anchor,targetUid:'e_1',unitSlot:anchor,text:'',emphasis:'normal' as const};
    p.callout(board,{...c,cls:'ft-heavy',value:'-5744'},390,844);
    p.callout(board,{...c,cls:'ft-status',label:'火引'},390,844);
    p.callout(board,{...c,cls:'ft-chain',label:'余焰',value:'-1766'},390,844);
    expect(layer.children).toHaveLength(1);
    expect(layer.children[0].querySelector('small')?.textContent).toBe('余焰 -1766');
  });

  it('consolidates simultaneous short same-unit status labels into one compact pill (VIS-002)',()=>{
    const p=new BattlePresentation();
    const layer=new Mark('main');
    const board=layer as unknown as HTMLElement;
    p.callout(board,{ x:195, y:210, targetUid:'foe_0', cls:'ft-status', text:'攻-', emphasis:'minor' },390,844);
    p.callout(board,{ x:195, y:210, targetUid:'foe_0', cls:'ft-status', text:'破甲', emphasis:'minor' },390,844);
    expect(layer.children).toHaveLength(1);
    expect(layer.children[0].querySelector('b')?.textContent).toBe('攻- · 破甲');
  });

  it('grades actual life lost independently of shield absorption and raw overkill',()=>{
    const show=(wound:number,cls='ft-dmg',value='-2400',relative=1)=>{
      const p=new BattlePresentation(),root=new Mark('main');
      p.callout(root as unknown as HTMLElement,{x:700,y:320,text:'',cls,value,wound,relative,absorbed:58000},1440,810);
      const el=root.children[0];
      return {tag:el.dataset,px:parseFloat(el.properties['--number']),text:el.querySelector('b')?.textContent};
    };
    const half=show(.5), deep=show(.8), full=show(1);
    expect(half.tag).toMatchObject({wound:'half'});
    expect(deep.tag).toMatchObject({wound:'deep'});
    expect(full.tag).toMatchObject({wound:'full'});
    expect(full.text).toBe('-2400');
    expect(half.px).toBeLessThan(deep.px);
    expect(deep.px).toBeLessThan(full.px);
    expect(show(.5,'ft-crit').px).toBeGreaterThan(half.px);
    expect(show(.5,'ft-dmg','-21000').px).toBe(half.px);
    expect(show(.18,'ft-crit','-750',2.5).tag).toHaveProperty('burst');
    expect(show(.18,'ft-crit','-50000',1).tag).not.toHaveProperty('burst');
    expect(show(.5,'ft-dmg','-750',2.5).px).toBeGreaterThan(half.px);
    expect(show(.14,'ft-shield','-750',5).tag).not.toHaveProperty('burst');
    expect(show(.09,'ft-dmg','-126071').tag).not.toHaveProperty('wound');
    for(const cls of ['ft-dot','ft-chain','ft-shield'])expect(show(1,cls).tag).not.toHaveProperty('wound');
  });

  it('anchors a reactive heal under the correct single hit even without a volley pin',()=>{
    const p=new BattlePresentation(),root=new Mark('main');
    const layer=root as unknown as HTMLElement;
    const base={x:195,y:260,text:'',targetUid:'boss',unitSlot:{x:195,y:300},emphasis:'critical' as const};
    p.callout(layer,{...base,cls:'ft-crit',label:'暴击',value:'-4068',relative:3},390,844);
    p.callout(layer,{...base,cls:'ft-heal',value:'+895'},390,844);
    expect(root.children).toHaveLength(1);
    expect(root.children[0].querySelector('b')?.textContent).toBe('-4068');
    expect(root.children[0].querySelector('em')?.textContent).toBe('疗 +895');
  });

  it('recoils only on the combat clock and gives a deep wound more reading time',()=>{
    const sample=(wound:number,reducedMotion=false)=>{
      const p=new BattlePresentation(),root=new Mark('main');
      p.callout(root as unknown as HTMLElement,{x:720,y:320,text:'',cls:'ft-heavy',value:'-21345',wound},1440,810);
      const el=root.children[0];
      const tick=(dt:number)=>{
        p.sync(null,{width:1440,height:810} as GlEngine,{battleSpeed:1,reducedMotion} as SettingsData,dt);
        return el.style.transform;
      };
      const peak=tick(.115);
      expect(tick(0)).toBe(peak);
      const recoil=tick(.112),rest=tick(.23);
      const [{life}]=Array.from((p as unknown as {numbers:Set<{life:number}>}).numbers);
      return {peak,recoil,rest,life};
    };
    const full=sample(1);
    expect(full.peak).toContain('scale(1.340)');
    expect(full.recoil).toMatch(/scale\(0\./);
    expect(full.rest).not.toContain('scale');
    expect(full.life).toBeGreaterThan(sample(.12).life);
    const calm=sample(1,true);
    expect(calm.peak).toBe(calm.rest);
    expect(calm.peak).not.toContain('scale');
  });

  it('closes retained ImageBitmap studies when clear() runs (MB-AUD-015)',()=>{
    const p=new BattlePresentation();
    const close=vi.fn();
    (p as unknown as { studies: Map<string, { close: () => void }> }).studies.set('nezha', { close });
    p.clear();
    expect(close).toHaveBeenCalledTimes(1);
    expect((p as unknown as { studies: Map<string, unknown> }).studies.size).toBe(0);
  });

  it('reuses the existing DOM node in-place across multi-hit combos without churn',()=>{
    const p=new BattlePresentation(),root=new Mark('main');
    const layer=root as unknown as HTMLElement;
    const anchor={x:195,y:240};
    const base={...anchor,anchor,unitSlot:anchor,targetUid:'e_0',text:'',emphasis:'major' as const};
    p.callout(layer,{...base,cls:'ft-heavy',value:'-3200'},390,844);
    const firstEl=root.children[0];
    p.callout(layer,{...base,cls:'ft-crit',label:'暴击',value:'-4800'},390,844);
    expect(root.children).toHaveLength(1);
    expect(root.children[0]).toBe(firstEl);
    expect(firstEl.querySelector('b')?.textContent).toBe('-4800');
    expect(firstEl.querySelector('span')?.dataset.brief).toBe('2击共8000');
  });

  it('caps simultaneous mobile AoE lightning arcs to 2 highest-impact hits and adds ft-aoe breathing room',()=>{
    const p=new BattlePresentation(),root=new Mark('main');
    const layer=root as unknown as HTMLElement;
    const targets=[
      {uid:'e_0',x:65,y:240,val:'-4000',rel:2.2},
      {uid:'e_1',x:195,y:240,val:'-9500',rel:3.1},
      {uid:'e_2',x:325,y:240,val:'-5200',rel:2.4},
      {uid:'e_3',x:65,y:340,val:'-12000',rel:3.5},
    ];
    for(const t of targets) {
      const anchor={x:t.x,y:t.y};
      p.callout(layer,{...anchor,anchor,unitSlot:anchor,targetUid:t.uid,text:'',cls:'ft-crit',label:'暴击',value:t.val,relative:t.rel,wound:.6,emphasis:'critical'},390,844);
    }
    const nums=Array.from((p as unknown as {numbers:Set<{charged?:boolean;total?:number}>}).numbers);
    const charged=nums.filter(n=>n.charged);
    expect(charged).toHaveLength(2);
    expect(charged.map(n=>n.total).sort((a,b)=>(a??0)-(b??0))).toEqual([9500,12000]);
  });

  it('folds extra short team-wide boons into the unit follow rotation on narrow mobile screens',()=>{
    const p=new BattlePresentation(),root=new Mark('main');
    const layer=root as unknown as HTMLElement;
    const slot={x:82,y:450};
    p.callout(layer,{x:82,y:418,unitSlot:slot,targetUid:'p_0',text:'护盾 +20992',cls:'ft-shield',label:'护盾',value:'+20992',emphasis:'normal'},390,844);
    p.callout(layer,{x:82,y:440,unitSlot:slot,targetUid:'p_0',text:'减伤45%',cls:'ft-buff',label:'减伤45%',value:'',emphasis:'minor'},390,844);
    p.callout(layer,{x:82,y:460,unitSlot:slot,targetUid:'p_0',text:'攻击+16%',cls:'ft-buff',label:'攻击+16%',value:'',emphasis:'minor'},390,844);
    expect(root.children).toHaveLength(1);
    const follow=root.children[0].querySelector('small');
    expect(follow?.textContent).toBe('减伤45%');
    expect(follow?.dataset.extra).toBe('攻击+16%');
  });

  it('folds unpinned conduction chain damage and redundant electrocute pills into the target cluster on mobile',()=>{
    const p=new BattlePresentation(),root=new Mark('main');
    const layer=root as unknown as HTMLElement;
    const anchor={x:195,y:240};
    p.callout(layer,{...anchor,anchor,unitSlot:anchor,targetUid:'e_1',text:'',cls:'ft-heavy',value:'-5262',emphasis:'major'},390,844);
    p.callout(layer,{...anchor,anchor,unitSlot:anchor,targetUid:'e_1',text:'',cls:'ft-chain',label:'水雷感电',value:'-4125',emphasis:'normal'},390,844);
    p.callout(layer,{x:210,y:230,unitSlot:anchor,targetUid:'e_1',text:'传导 -823',cls:'ft-chain',label:'传导',value:'-823',emphasis:'normal'},390,844);
    p.callout(layer,{x:210,y:220,unitSlot:anchor,targetUid:'e_1',text:'感电',cls:'ft-status',label:'感电',value:'',emphasis:'minor'},390,844);
    expect(root.children).toHaveLength(1);
    expect(root.children[0].querySelector('small')?.textContent).toBe('水雷感电 -4948');
  });
});
