import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GlEngine } from '../../render/glEngine';
import type { SettingsData } from '../../types';
import { BattlePresentation } from '../battlePresentation';

// The presentation layer places numbers without reading browser geometry.
class Mark {
  style = { left:'', top:'', setProperty() {} };
  className = '';
  classList = { toggle() {}, contains: (token: string) => this.className.split(/\s+/).includes(token) };
  dataset = {};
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

  it('consolidates simultaneous short same-unit status labels into one compact pill (VIS-002)',()=>{
    const p=new BattlePresentation();
    const layer=new Mark('main');
    const board=layer as unknown as HTMLElement;
    p.callout(board,{ x:195, y:210, targetUid:'foe_0', cls:'ft-status', text:'攻-', emphasis:'minor' },390,844);
    p.callout(board,{ x:195, y:210, targetUid:'foe_0', cls:'ft-status', text:'破甲', emphasis:'minor' },390,844);
    expect(layer.children).toHaveLength(1);
    expect(layer.children[0].querySelector('b')?.textContent).toBe('攻- · 破甲');
  });

  it('closes retained ImageBitmap studies when clear() runs (MB-AUD-015)',()=>{
    const p=new BattlePresentation();
    const close=vi.fn();
    (p as unknown as { studies: Map<string, { close: () => void }> }).studies.set('nezha', { close });
    p.clear();
    expect(close).toHaveBeenCalledTimes(1);
    expect((p as unknown as { studies: Map<string, unknown> }).studies.size).toBe(0);
  });
});
