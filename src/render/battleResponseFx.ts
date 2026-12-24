import type { FxSystem } from './fxSystem';
import type { Point, RGB } from './battleMotion';

const ICE: RGB = [0.36, 0.83, 1];
const FIRE: RGB = [1, 0.36, 0.17];
const VIOLET: RGB = [0.79, 0.44, 1];
const GOLD: RGB = [1, 0.81, 0.34];

/** The phase change is shown at the living boss, including when it interrupts a combo. */
export function playBossPhase(fx: FxSystem, id: string, point: Point, width: number, height: number): void {
  const { x, y } = point;
  const side = x > width * 0.5 ? -1 : 1;
  const scale = Math.max(0.53, Math.min(1.13, width / 610, height / 704));
  const color = id === 'boss_aobing' ? ICE : id === 'boss_luohou' || id === 'boss_wenzhong' ? VIOLET :
    id === 'boss_lijing' ? GOLD : FIRE;
  const minimal = fx.reducedMotion || fx.turbo;
  const crest = (propId: string, offsetX: number, offsetY: number, w: number, h: number, angle = 0) => {
    const endX = x + offsetX * scale;
    const endY = y + offsetY * scale;
    fx.spawnProp({
      propId, x0: minimal ? endX : x, y0: minimal ? endY : y + 12 * scale,
      x1: endX, y1: endY, arcH: minimal ? 0 : 35 * scale,
      w0: w * scale * (minimal ? 1 : 0.44), h0: h * scale * (minimal ? 1 : 0.44),
      w1: w * scale, h1: h * scale,
      rot0: angle - (minimal ? 0 : 0.16 * side), rotSpeed: minimal ? 0 : 0.3 * side,
      delay: 0.05, life: fx.turbo ? 0.37 : 0.84, tint: [1, 1, 1, 1], easeOut: true,
    });
  };
  fx.addShake(8);
  fx.addShockwave(x, y, 0.8);
  fx.spawnLight(x, y + 31, 165 * scale, [...color, 0.69], 0.8);
  fx.spawnRing(x, y + 28, 16, 152 * scale, [...color, 0.88], 0.83, 6, true, true, 0.49);
  fx.spawnSparks(x, y + 9, 17, [...color, 1], 210 * scale, 8, 0.61, -94, 'shard');
  if (id === 'boss_luohou') {
    crest('prop_chaos_lotus', 94 * side, -12, 128, 107);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const s = scale * (i % 2 ? 12 : 19);
      fx.spawnProp({
        propId: 'prop_stone_violet', x0: x, y0: y, x1: x, y1: y, arcH: 0, w0: s, h0: s, w1: s, h1: s,
        rot0: angle, rotSpeed: minimal ? 0 : -0.68, delay: 0.06, life: fx.turbo ? 0.32 : 0.79,
        orbitCenter: { x, y, rx: 134 * scale, ry: 68 * scale, ang0: angle, angSpeed: minimal ? 0 : 1.37 },
        tint: [1, 1, 1, 0.95],
      });
    }
  } else if (id === 'boss_lijing') {
    crest('prop_pagoda_tower', 92 * side, -11, 105, 131);
    fx.spawnRing(x + 88 * side * scale, y + 13 * scale, 6, 81 * scale, [...GOLD, 0.9], 0.65, 5, false, true, 0.51);
  } else if (id === 'boss_wenzhong') {
    for (const sign of [-1, 1]) {
      const sx = x + sign * 92 * scale;
      crest('prop_thunder_whip', sign * 87, 0, 135, 68, -sign * 1.16);
      if (!minimal) fx.spawnBeam(sx, y - 131 * scale, x, y + 18, 57, [...ICE, 0.88], 0.61, 6);
    }
  } else if (id === 'boss_aobing') {
    crest('prop_tri_glaive', side * 83, -6, 159, 80, -side * 1.22);
    if (!minimal) fx.spawnClip('water_splash', x, y + 27, 225 * scale, 179 * scale, 0.71, [...ICE, 0.79]);
  } else {
    crest('prop_jingu_bang', 88 * side, -8, 168, 56, -side * 1.06);
    for (const sign of [-1, 1]) {
      fx.spawnFlame(x + 63 * sign * scale, y + 17, 61 * scale, [...FIRE, 0.83], 0.69);
    }
  }
}
