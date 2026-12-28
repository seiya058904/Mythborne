import type { GlEngine, PropDrawItem } from './glEngine';
import type { FxSystem } from './fxSystem';
import { mix, smooth, type RGB } from './battleMotion';

export interface FormationField {
  cx: number;
  cy: number;
  anchorX: number;
  anchorY: number;
  scrollId?: string;
  propId: string;
  color: RGB;
  isEnemy: boolean;
}

interface Inscription {
  plate: string;
  crest: string;
  color: RGB;
  ratio: number;
}

const INSCRIPTIONS: Record<string, Inscription> = {
  array_zhuxian: { plate: 'prop_array_sword', crest: 'prop_sword_zhuxian', color: [1, 0.52, 0.37], ratio: 32 / 96 },
  array_bagua: { plate: 'prop_array_bagua', crest: 'prop_xingtian_shield', color: [1, 0.75, 0.36], ratio: 72 / 64 },
  array_liangyi: { plate: 'prop_array_liangyi', crest: 'prop_taiji_scroll', color: [0.53, 0.91, 1], ratio: 64 / 96 },
  array_wuxing: { plate: 'prop_array_five_elem', crest: 'prop_five_stones', color: [0.42, 1, 0.77], ratio: 1 },
  array_jiuqu: { plate: 'prop_array_jiuqu', crest: 'prop_golden_dipper', color: [1, 0.73, 0.28], ratio: 64 / 72 },
};
const SWORDS = ['prop_sword_zhuxian', 'prop_sword_luxian', 'prop_sword_xianxian', 'prop_sword_juexian'];
const STONES = ['prop_stone_red', 'prop_stone_gold', 'prop_stone_jade', 'prop_stone_azure', 'prop_stone_violet'];
const BLUE: RGB = [0.33, 0.81, 1];
const GOLD: RGB = [1, 0.82, 0.37];
const tint = (rgb:RGB, opacity:number):[number,number,number,number] =>
  [rgb[0], rgb[1], rgb[2], opacity];
const TAU = Math.PI * 2;
const diameter = (w: number, h: number) => Math.min(465, w * 0.71, h * 0.565);
const aspect = (w: number, h: number) => w < 580 && h > w ? 0.57 : 0.46;
const groundY = (field: FormationField, h: number) => field.cy + (field.isEnemy ? Math.min(11, h * 0.017) : 0);

/** Animate the seal at board scale. The bearer remains visible at both ends of the tether. */
export function unfoldFormation(fx: FxSystem, field: FormationField, w: number, h: number, broken: boolean): void {
  const { cx, anchorX: ax, anchorY: ay, isEnemy, scrollId = 'array_bagua' } = field;
  const cy = groundY(field, h);
  const m = INSCRIPTIONS[scrollId] ?? INSCRIPTIONS.array_bagua;
  const col = isEnemy ? field.color : m.color;
  const d = diameter(w, h);
  const r = aspect(w, h);
  const extent = d * 0.5;
  const emblem = Math.min(86, d * 0.26);
  if (broken) {
    fx.addShake(9);
    fx.addShockwave(cx, cy, 0.75);
    fx.addFlash(0.11, [1, 0.32, 0.24]);
    fx.spawnSlash(cx, cy, d * 0.79, d * 0.16, -0.28, [0.95, 0.25, 0.22, 0.86], 5, 0.52, false);
    fx.spawnSparks(cx, cy, 23, [1, 0.42, 0.28, 0.95], 228, 9, 0.72, 180, 'shard');
    fx.spawnSparks(ax, ay, 13, [0.95, 0.30, 0.25, 0.95], 170, 8, 0.58, 160, 'shard');
    fx.spawnProp({
      propId: m.crest, x0: cx, y0: cy, x1: cx, y1: cy + emblem * 0.34,
      arcH: fx.reducedMotion ? 0 : 16, w0: emblem, h0: emblem * m.ratio, w1: 8, h1: 8,
      rot0: 0, rotSpeed: fx.reducedMotion ? 0 : -1.3, delay: 0, life: 0.45, tint: [1, 0.45, 0.4, 0.9],
    });
    return;
  }
  fx.spawnLight(cx, cy, extent, [...col, 0.47], 0.81);
  fx.spawnLight(ax, ay + 15, emblem, [...GOLD, 0.48], 0.65);
  fx.spawnRing(cx, cy, 17, extent, [...col, 0.76], 0.75, 5, false, true, r);
  fx.spawnRing(ax, ay + 17, 12, emblem * 0.83, [...GOLD, 0.83], 0.63, 5, true, true, 0.5);
  fx.spawnSparks(ax, ay, 13, [1, 0.92, 0.58, 0.83], 110, 7, 0.57, -45, 'star');
  if (scrollId === 'array_zhuxian') {
    for (let i = 0; i < 4; i++) {
      const phi = (i + 0.5) * TAU / 4;
      const x = Math.cos(phi), y = Math.sin(phi) * r;
      fx.spawnProp({
        propId: SWORDS[i], x0: cx + x * d * 0.16, y0: cy + y * d * 0.16,
        x1: cx + x * extent, y1: cy + y * extent, arcH: fx.reducedMotion ? 0 : emblem * 0.41,
        w0: emblem, h0: emblem / 3, w1: d * 0.14, h1: d * 0.14 / 3,
        rot0: Math.atan2(y, x), rotSpeed: 0, delay: 0.032 * i, life: 0.58,
        tint: [1, 1, 1, 1], easeOut: true,
      });
    }
  } else {
    fx.spawnProp({
      propId: m.crest, x0: cx, y0: cy, x1: cx, y1: cy - emblem * 0.41,
      arcH: fx.reducedMotion ? 0 : emblem * 0.15, w0: emblem * 0.52, h0: emblem * m.ratio * 0.52,
      w1: emblem, h1: emblem * m.ratio, rot0: -0.09, rotSpeed: fx.reducedMotion ? 0 : 0.29,
      delay: 0, life: 0.66, tint: [1, 1, 1, 0.99], easeOut: true,
    });
  }
}

/** Draw in the existing ground batch, behind the units. Flatten the rune in
 * perspective, keeping orbiting artifacts at their native pixel proportions. */
export function drawFormations(
  gl: GlEngine, fields: FormationField[], deployment: number[], time: number, reduced: boolean, casting: boolean,
): void {
  const sprites: PropDrawItem[] = [];
  const ratio = aspect(gl.width, gl.height);
  for (const field of fields) {
    const { cx, isEnemy } = field;
    const cy = groundY(field, gl.height);
    const key = field.scrollId ?? field.propId;
    const m = INSCRIPTIONS[key];
    const color = isEnemy || !m ? field.color : m.color;
    const t = reduced ? 0 : time * (isEnemy ? -1 : 1);
    const progress = smooth(deployment[Number(isEnemy)]);
    const alpha = (casting ? 0.55 : 1) * (0.24 + 0.76 * progress);
    const d = diameter(gl.width, gl.height) * (reduced ? 1 : 0.31 + 0.69 * progress);
    const h = d * ratio;
    const ax = field.anchorX;
    const ay = field.anchorY + Math.min(36, gl.height * 0.046);
    const pulse = 0.87 + 0.13 * Math.sin(t * 2.1);
    const plate = m && gl.propFrames[m.plate] ? m.plate : field.propId;
    if (isEnemy) {
      // A narrow ink rim separates light filigree from the distant palace sky.
      sprites.push({ propId: plate, x: cx, y: cy + 2, w: d + 5, h: h + 4, rot: 0,
        tint: [0.04, 0.01, 0.08, alpha * 0.63] });
    }
    sprites.push({ propId: plate, x: cx, y: cy, w: d, h, rot: 0,
      tint: isEnemy ? [1, 0.82, 0.79, alpha * 0.85] : [1, 1, 1, alpha * 0.73] });
    gl.pushFxQuad(cx, cy, d * 1.22, h * 1.22, tint(color, 0.23 * alpha * pulse), 0, 1, 0, 6, true);
    gl.pushFxQuad(cx, cy, d + 9, h + 5, tint(color, 0.47 * alpha * pulse), 0, 2, 0, 3, true);
    const bearing = Math.atan2(ay - cy, ax - cx);
    const distance = Math.hypot(ax - cx, ay - cy);
    const ring = Math.min(114, gl.width * 0.25, gl.height * 0.21);
    gl.pushFxQuad(ax, ay, ring, ring * 0.48, tint(color, 0.76 * alpha), 0, 2, 10 + Math.abs(t) * 0.5, 4, true);
    if (distance > ring * 0.4) {
      const flow = reduced ? 0.54 : (time * 0.55) % 1;
      gl.pushFxQuad((cx + ax) * 0.5, (cy + ay) * 0.5, distance, 9, tint(color, 0.58 * alpha), bearing, 3, 0.5, 11.6, true);
      gl.pushFxQuad(mix(cx, ax, flow), mix(cy, ay, flow), 13, 13, tint(GOLD, 0.72 * alpha), 0, 0, 1, 2, true);
    }

    if (key === 'array_zhuxian') {
      const settle = smooth((progress - 0.91) / 0.09);
      for (let i = 0; i < 4; i++) {
        const phi = (i + 0.5) * TAU / 4 + 0.16 * Math.sin(t * 0.48);
        const dx = Math.cos(phi), dy = Math.sin(phi) * ratio;
        sprites.push({ propId: SWORDS[i], x: cx + dx * d * 0.5, y: cy + dy * d * 0.5,
          w: d * 0.14, h: d * 0.14 / 3, rot: Math.atan2(dy, dx), tint: [1, 1, 1, 0.84 * alpha * settle] });
      }
    } else if (key === 'array_bagua') {
      // The eight trigram groups, with broken yin and solid yang strokes.
      const stroke=tint(color, 0.71 * alpha);
      for (let i = 0; i < 8; i++) {
        const phi = i * TAU / 8 + t * 0.11;
        const dx = Math.cos(phi), dy = Math.sin(phi) * ratio;
        const rotation = Math.atan2(dx * ratio, -Math.sin(phi));
        for (let line = 0; line < 3; line++) {
          const r = d * (0.492 + line * 0.017);
          const x = cx + dx * r, y = cy + dy * r;
          const broken = ((i ^ (i >> 1)) & (1 << line)) === 0;
          const half = broken ? d * 0.018 : 0;
          const len = broken ? d * 0.025 : d * 0.061;
          const count = broken ? 2 : 1;
          for (let part = 0; part < count; part++) {
            const offset = part ? half : -half;
            gl.pushFxQuad(x + Math.cos(rotation) * offset, y + Math.sin(rotation) * offset,
              len, Math.max(1, d * 0.005), stroke, rotation, 0, 0, 0, true);
          }
        }
      }
    } else if (key === 'array_wuxing') {
      for (let i = 0; i < 5; i++) {
        const phi = i * TAU / 5 - Math.PI * 0.5;
        const r = d * (0.469 + 0.016 * Math.sin(t * 2.2 + i));
        const s = d * 0.068;
        sprites.push({ propId: STONES[i], x: cx + r * Math.cos(phi), y: cy + r * Math.sin(phi) * ratio,
          w: s, h: s, rot: 0, tint: [1, 1, 1, 0.89 * alpha] });
      }
    } else if (key === 'array_liangyi') {
      for (let i = 0; i < 2; i++) {
        const trail:[number,number,number,number]=i ? [0.09, 0.08, 0.21, alpha] : [0.85, 1, 1, alpha];
        for (let j = 0; j < 7; j++) {
          const phi = i * Math.PI + t * 0.81 - j * 0.105;
          const size = d * (0.092 - j * 0.011);
          gl.pushFxQuad(cx + d * 0.47 * Math.cos(phi), cy + h * 0.47 * Math.sin(phi),
            size, size * 0.81, trail,
            0, 1, 0, 7, !i);
        }
      }
    } else if (key === 'array_jiuqu') {
      const wave=tint(BLUE, 0.58 * alpha), mote=tint(GOLD, 0.81 * alpha);
      for (let i = 0; i < 9; i++) {
        const phi = i * TAU / 9 + t * 0.39;
        const r = d * (0.47 + 0.034 * Math.sin(phi * 3));
        const x = cx + Math.cos(phi) * r, y = cy + Math.sin(phi) * ratio * r;
        const rot = Math.atan2(Math.cos(phi) * ratio, -Math.sin(phi));
        gl.pushFxQuad(x, y, d * 0.23, h * 0.11, wave, rot, 3, i, 21.8, true);
        gl.pushFxQuad(x, y, 12, 12, mote, 0, 0, i, 2, true);
      }
    }
  }
  gl.drawProps(sprites);
}
