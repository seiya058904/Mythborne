import { expect, it, vi } from 'vitest';
import { ALL_TREASURE_IDS, TREASURES, TREASURE_PACK_TIERS } from '../../data/treasures';
import { DEITIES, SUMMON_DEITY_IDS } from '../../data/deities';
import { HERO_PITY, ORIGIN_TARGETS, PACK_TIERS } from '../../data/packs';
import { createFreshSave } from '../../engine/saveManager';
import { relicPortraits } from '../../render/battleRelic';
import catalogue from '../../../public/assets/treasures_atlas.json';
import type { MythborneApp } from '../app';
import { Vault } from '../vault';

it('quotes every recruit for the next draw, including ordinary and personal guarantees',()=>{
  const vault=new Vault();
  const save=createFreshSave(0);
  const render=()=>vault.render({save} as MythborneApp);
  const rate=(html:string,id:string)=>html.split(`data-hero-odds="${id}"`)[1].split('<dd>')[1].split('</dd>')[0];
  for (const tier of ['bronze','epic','primordial'] as const) {
    vault.deityTierId=tier;
    const pack=PACK_TIERS[tier];
    save.originProgress=0;
    save.pityLegend=HERO_PITY.red-1;
    const normal=render();
    expect(normal.match(/data-hero-odds=/g)).toHaveLength(SUMMON_DEITY_IDS.length);
    for(const id of SUMMON_DEITY_IDS) expect(normal).toContain(`data-hero-odds="${id}"><dt>${DEITIES[id].name}</dt>`);
    expect(normal).not.toContain('boss_luohou');
    expect(normal).toContain(`本卷 +${pack.originStep}`);
    expect(rate(normal,'nezha')).toBe('0%');
    for (const {id,share,goal} of ORIGIN_TARGETS) {
      expect(rate(normal,id)).toBe(`${Number((pack.weights[4]*share).toFixed(4))}%`);
      expect(normal).toContain(`至多 ${Math.ceil(goal/pack.originStep)} 卷`);
    }
    save.originProgress=ORIGIN_TARGETS[0].goal-pack.originStep;
    const due=render();
    expect(rate(due,'luohou')).toBe('100%');
    expect(rate(due,'hongjun')).toBe('0%');
    expect(due).toContain('本卷必得');
  }
  save.pityLegend=34;
  save.roster.luohou={id:'luohou',level:1,stars:1,realm:0,skillLv:1};
  const prior=structuredClone(save);
  const resumed=render();
  expect(resumed).toContain(`${save.pityLegend} / ${HERO_PITY.red}`);
  expect(resumed).toContain('已收录');
  expect(resumed).not.toContain('本卷必得');
  expect(save).toEqual(prior);
  vault.mode='treasure';
  expect(render()).not.toContain('定向保底');
});

it('includes the selected pack guarantee in the compact offer and the odds panel, including paid offers',()=>{
  const vault=new Vault();
  const save=createFreshSave(0);
  for(const mode of ['deity','treasure'] as const) {
    vault.mode=mode;
    for(const index of [0,1,2] as const) {
      vault.deityTierId=(['bronze','epic','primordial'] as const)[index];
      vault.treasureTierId=(['postnatal','innate','chaos_vault'] as const)[index];
      const pack=mode==='deity'?PACK_TIERS[vault.deityTierId]:TREASURE_PACK_TIERS[vault.treasureTierId];
      for(const free of [1,0]) {
        save.freePacks[vault.deityTierId]=save.freeTreasurePacks[vault.treasureTierId]=free;
        const html=vault.render({save} as MythborneApp);
        expect(html).toContain(`<span class="pack-summary">${pack.subtitle}</span>`);
        expect(html).toContain(`<p class="pack-summary"><strong>${pack.name}</strong> ${pack.subtitle}</p>`);
        const caption=html.split('<div class="price-caption">')[1].split('</b>')[0];
        expect(caption.includes('持有')).toBe(!free);
      }
    }
  }
});

it.each(['deity','treasure'] as const)('previews the %s price and remaining jade before confirming any spend',mode=>{
  const vault=new Vault();
  vault.mode=mode;
  const save=createFreshSave(0);
  const pack=mode==='deity'?PACK_TIERS[vault.deityTierId]:TREASURE_PACK_TIERS[vault.treasureTierId];
  save.freePacks[vault.deityTierId]=save.freeTreasurePacks[vault.treasureTierId]=0;
  save.jade=pack.costJade+71;
  const before=structuredClone(save);
  const host={save,renderUi:vi.fn()} as unknown as MythborneApp;
  vault['open'](host);
  expect(save).toEqual(before);
  const html=vault.render(host);
  const dialog=html.split('<dialog class="payment"')[1].split('</dialog>')[0];
  expect(dialog).toContain(pack.name);
  expect(dialog).toContain(`<strong>${pack.costJade}</strong>灵玉`);
  expect(dialog).toContain('启后余 71');
  expect(dialog).toContain('data-vault-cancel autofocus');
  expect(html.match(/id="btn-rip-pack"/g)).toHaveLength(1);
});

it.each(['deity','treasure'] as const)('canceling a conflicted %s payment closes the dialog and requires a new confirmation',mode=>{
  const vault=new Vault();
  vault.mode=mode;
  const save=createFreshSave(0);
  save.freePacks[vault.deityTierId]=save.freeTreasurePacks[vault.treasureTierId]=0;
  save.jade=10000;
  const prior=structuredClone(save);
  const host={save,renderUi:vi.fn(),showToast:vi.fn()} as unknown as MythborneApp;
  const changed=JSON.stringify({...save,gold:save.gold+25});
  vi.stubGlobal('localStorage',{getItem:()=>changed});
  try {
    vault['open'](host);
    expect(vault.render(host)).toContain('<dialog class="payment"');
    vault['open'](host);
    expect(vault.phase).toBe('idle');
    expect(vault.render(host)).not.toContain('<dialog class="payment"');
    expect(host.showToast).toHaveBeenCalledWith(expect.stringContaining('其他页面'));
    expect(save).toEqual(prior);
    vault['open'](host);
    expect(vault.render(host)).toContain('<dialog class="payment"');
    expect(host.showToast).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps the collection, hand and battle plates in the same order',()=>{
  const frames:Record<string,{x:number;y:number;w:number;h:number}>=catalogue.frames;
  for(const id of ALL_TREASURE_IDS) {
    const art=TREASURES[id].artId;
    const slot=relicPortraits[id][0];
    const col=slot%6, row=Math.floor(slot/6);
    expect(frames[art],id).toMatchObject({x:2+98*col,y:2+114*row,w:96,h:112});
    expect(frames[art+'_icon'],id).toMatchObject({x:2+66*col,y:458+66*row,w:64,h:64});
  }
});

it('turns exactly one more card per advance and announces each prize at mid-flip',()=>{
  const vault=new Vault();
  const sound=vi.fn();
  const host={reducedMotion:true,settings:{reducedMotion:false,fastReveal:false},sound:{playTreasureReveal:sound},
    renderUi:vi.fn()} as unknown as MythborneApp;
  vault.phase='revealing';
  vault.items=['kaiti_axe','chaos_bell'].map(id=>({kind:'treasure',id,name:TREASURES[id].name,
    rank:4,newCard:true,color:'#ffffff',subtitle:'',growth:0}));
  for(const idx of [0,1]) {
    vault.advance(host);
    expect(vault.revealIdx).toBe(idx);
    expect(vault.flipped).toBe(true);
    expect(vault.shown).toBe(false);
    vault.update(.04,host);
    vault.advance(host);
    expect(vault.shown).toBe(false);
    vault.update(.03,host);
    expect(vault.shown).toBe(true);
    vault.update(.4,host);
    expect(sound).toHaveBeenCalledTimes(idx+1);
  }
  vault.advance(host);
  expect(vault.phase).toBe('summary');
});
