import { expect, it, vi } from 'vitest';
import { ALL_TREASURE_IDS, TREASURES, TREASURE_PACK_TIERS } from '../../data/treasures';
import { PACK_TIERS } from '../../data/packs';
import { createFreshSave } from '../../engine/saveManager';
import { relicPortraits } from '../../render/battleRelic';
import catalogue from '../../../public/assets/treasures_atlas.json';
import type { MythborneApp } from '../app';
import { Vault } from '../vault';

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
  const host={settings:{reducedMotion:true,fastReveal:false},sound:{playTreasureReveal:sound},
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
