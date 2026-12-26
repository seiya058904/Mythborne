import { describe, expect, it } from 'vitest';
import { eyeMarks, breathAt } from '../../render/closeupGaze';
import { deityAspect } from '../../data/apotheosis';
import { PLAYABLE_DEITY_IDS } from '../../data/deities';
import { nameplate } from '../portraitStudy';
import { closeUpPath, realmFor } from '../../render/battlePrelude';
import type { CinematicBanner } from '../../render/choreographer';

const paintings = import.meta.glob('/public/assets/ui/oaths/*.webp');

describe('large painted portraits', () => {
  it('has separate playable artwork and gesture landmarks for both forms', () => {
    const used = new Set<string>();
    for (const id of PLAYABLE_DEITY_IDS) {
      for (const awakened of [false, true]) {
        const { artId } = deityAspect(id, awakened);
        expect(paintings[`/public/assets/ui/oaths/${artId}.webp`], artId).toBeDefined();
        expect(used.has(artId), artId).toBe(false);
        used.add(artId);
        expect(closeUpPath(artId)).toBe('ui/oaths/'+artId+'.webp');
        const [realm,index]=realmFor(id,awakened);
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index,artId).toBeLessThan(['genesis-sky','north-sea'].includes(realm)?1:4);
        if(id==='kunpeng'&&awakened)expect([realm,index]).toEqual(['north-sea',0]);
      }
    }
  });

  it('keeps eye strokes inside each print and the two saints on separate beats',()=>{
    for(const id of PLAYABLE_DEITY_IDS)for(const key of [id,id+'_awakened']){
      const eyes=eyeMarks.get(key)!;
      expect(eyes,key).toBeDefined();
      const t=.326+.214*eyes.offset;
      expect(breathAt(eyes,0)).toBe(0);
      expect(breathAt(eyes,1)).toBe(0);
      expect(eyes.pair).toBe(id==='xifang');
      if(!eyes.points[2]){
        expect(['fuxi','guanyin_awakened','laojun','laojun_awakened','sha_wujing_awakened','tang_sanzang']).toContain(key);
        expect(breathAt(eyes,t)).toBe(0);
        continue;
      }
      expect(breathAt(eyes,t)).toBeCloseTo(1);
      expect(eyes.points.every(x=>x>=0&&x<=200),key).toBe(true);
      if(eyes.pair){
        expect(breathAt(eyes,t,.207)).toBe(0);
        expect(breathAt(eyes,t+.207,.207)).toBeCloseTo(1);
      }
    }
  });

  it('gives exclusives and ultimates the same complete composition',()=>{
    for (const id of PLAYABLE_DEITY_IDS)for(const tag of ['exclusive','ultimate'] as const){
      const html=nameplate({tag,deityId:id,team:'player',title:'开天辟地',maxTimer:1,timer:.5,kicker:'',accentHex:'#fff'} as CinematicBanner);
      expect(html).toContain('class="cut-crown"');
      expect(html).toContain('class="cut-title"');
      expect(html).toContain('class="cut-credit"');
      expect(html).toContain('data-strike="'+tag+'"');
    }
  });
});
