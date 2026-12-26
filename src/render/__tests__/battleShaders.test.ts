import { describe, expect, it } from 'vitest';
import {
  BATTLE_REALM_IDS,
  FX_STROKE_BANDS,
  REALM_PLAIN_FS,
  REALM_SKY_FS,
  fxStrokeBand,
  splitStrokeBands,
} from '../battleShaders';
import { BATTLE_STROKE_GLSL } from '../battleSky';
import {
  CARD_BACK_FS,
  CARD_DEITY_FS,
  CARD_FIGURE_FS,
  CARD_TREASURE_FS,
} from '../shaders';

function braceDelta(src: string): number {
  let depth = 0;
  for (const ch of src) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth < 0) return -999;
  }
  return depth;
}

describe('split battle & card shaders', () => {
  it('partitions all 66 battle stroke modes (9..75) across 6 balanced bands even after GLSL minification', () => {
    expect(FX_STROKE_BANDS).toHaveLength(6);
    for (let m = 0; m <= 8; m++) expect(fxStrokeBand(m)).toBe(0);
    let prev = 0;
    for (let m = 9; m <= 75; m++) {
      const band = fxStrokeBand(m);
      expect(band).toBeGreaterThanOrEqual(1);
      expect(band).toBeLessThanOrEqual(6);
      expect(band).toBeGreaterThanOrEqual(prev);
      prev = band;
    }
    const minified = BATTLE_STROKE_GLSL
      .split('\n')
      .map(l => l.replace(/\/\/[^\n]*/g, '').trim().replace(/ ?([(),;{}?:=*\/<>&|!]) ?/g, '$1'))
      .filter(Boolean)
      .join('\n');
    const minBands = splitStrokeBands(minified);
    expect(minBands).toHaveLength(6);
    for (const [i, src] of FX_STROKE_BANDS.entries()) {
      expect(src).toContain('#version 300 es');
      expect(braceDelta(src)).toBe(0);
      expect(src.length).toBeGreaterThan(2000);
      expect(braceDelta(minBands[i])).toBe(0);
      expect(minBands[i].length).toBeGreaterThan(1500);
    }
  });

  it('builds balanced per-realm plain and sky backdrop shaders', () => {
    for (const id of BATTLE_REALM_IDS) {
      expect(braceDelta(REALM_PLAIN_FS[id])).toBe(0);
      expect(braceDelta(REALM_SKY_FS[id])).toBe(0);
      expect(REALM_PLAIN_FS[id]).not.toContain('battleSky(');
      expect(REALM_SKY_FS[id]).toContain(`const int u_realm = ${id};`);
      expect(REALM_SKY_FS[id]).toContain('battleSky(');
    }
  });

  it('keeps split card fragment shaders balanced and specialized', () => {
    for (const src of [CARD_DEITY_FS, CARD_TREASURE_FS, CARD_BACK_FS, CARD_FIGURE_FS]) {
      expect(src).toContain('#version 300 es');
      expect(braceDelta(src)).toBe(0);
    }
    expect(CARD_DEITY_FS).toContain('posePoint(');
    expect(CARD_TREASURE_FS).not.toContain('posePoint(');
    expect(CARD_BACK_FS).not.toContain('posePoint(');
    expect(CARD_FIGURE_FS).toContain('posePoint(');
  });
});
