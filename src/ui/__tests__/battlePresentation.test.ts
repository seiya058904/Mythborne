import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GlEngine } from '../../render/glEngine';
import type { SettingsData } from '../../types';
import { BattlePresentation } from '../battlePresentation';

// The presentation layer places numbers without reading browser geometry.
class Mark {
  style = { left:'', top:'', setProperty() {} };
  classList = { toggle() {} };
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
});
