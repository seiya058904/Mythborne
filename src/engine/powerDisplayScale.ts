/**
 * Legacy-sized player units. The fixed knots are based on representative old
 * catalogue and formation medians. Keep this table independent of refits.
 */
const heroScale = [
  [4_800, 2_800], [39_000, 16_350], [149_000, 47_000], [301_000, 68_500], [2_556_000, 95_000],
] as const;
const formationScale = [
  [40_000, 20_750], [111_000, 50_000], [281_000, 100_000], [962_000, 275_000],
  [2_260_000, 435_000], [10_000_000, 620_000], [95_000_000, 780_000],
] as const;
const scales = { deity: heroScale, formation: formationScale };

export function displayPower(equivalent: number, scope: keyof typeof scales) {
  if (equivalent <= 0) return 0;
  const curve = scales[scope];
  const next = curve.findIndex(([anchor]) => equivalent <= anchor);
  const right = next === -1 ? curve.length - 1 : Math.max(1, next);
  const [x0, y0] = curve[right - 1], [x1, y1] = curve[right];
  const weight = Math.log(equivalent / x0) / Math.log(x1 / x0);
  return Math.max(1, Math.round(y0 * Math.exp(weight * Math.log(y1 / y0))));
}
