import { describe, expect, it } from 'vitest';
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
        const [realm,index]=realmFor(id);
        expect(index).toBeLessThan(realm==='genesis-sky'?1:4);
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
