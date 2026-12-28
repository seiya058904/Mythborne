// A single oscillator can carry several partials with the same envelope.
// 249/100 and 689/250 keep the inharmonic stone and bronze pitches distinct.
const TRIANGLE = 8 / Math.PI ** 2;
const spectra = {
  jade: [[100, 1], [249, .18]],
  bronze: [[250, 1], [500, .24], [689, .1 * TRIANGLE]],
  silk: [[1, TRIANGLE], [2, .25], [3, .06 - TRIANGLE / 9], [5, TRIANGLE / 25],
    [7, -TRIANGLE / 49], [9, TRIANGLE / 81], [11, -TRIANGLE / 121], [13, TRIANGLE / 169], [15, -TRIANGLE / 225]],
  // Keep a brief midrange attack audible on speakers with little bass.
  body: [[1, .93], [2, .19], [3, .085], [4, .067], [5, .034]],
} as const;

type Instrument = keyof typeof spectra;
const banks = new WeakMap<BaseAudioContext, Partial<Record<Instrument, PeriodicWave>>>();

function wave(ctx: BaseAudioContext, name: Instrument) {
  let bank = banks.get(ctx);
  if (!bank) {
    bank = {};
    banks.set(ctx, bank);
  }
  const ready = bank[name];
  if (ready) return ready;
  const partials = spectra[name];
  const levels = new Float32Array(partials.at(-1)![0] + 1);
  for (const [index, amplitude] of partials) levels[index] = amplitude;
  return bank[name] = ctx.createPeriodicWave(new Float32Array(levels.length), levels, { disableNormalization: true });
}

/** Build one table per idle turn after audio unlock. A real gesture can
 * always use the same cache immediately, even without idle callbacks. */
export function warmInstruments(ctx: BaseAudioContext) {
  if (typeof requestIdleCallback !== 'function') return;
  const queue: Instrument[] = ['jade', 'silk', 'bronze', 'body'];
  const next = () => {
    wave(ctx, queue.shift()!);
    if (queue.length) requestIdleCallback(next, { timeout: 250 });
  };
  requestIdleCallback(next, { timeout: 250 });
}

export function instrument(ctx: BaseAudioContext, name: Instrument, hz: number, at: number) {
  const source = ctx.createOscillator();
  source.setPeriodicWave(wave(ctx, name));
  source.frequency.setValueAtTime(hz / spectra[name][0][0], at);
  return source;
}
