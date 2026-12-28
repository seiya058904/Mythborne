/**
 * The compressor's attack lets short, coincident transients through. Leave
 * everything below -2.5 dBFS unchanged. Above it, approach the ceiling
 * continuously, reserving about 1 dB for reconstruction or Opus capture.
 */
export function peakCurve() {
  const knee = .75, span = .14;
  const curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; ++i) {
    const x = 2 * i / (curve.length - 1) - 1;
    curve[i] = Math.abs(x) <= knee ? x :
      Math.sign(x) * (knee + span * Math.tanh((Math.abs(x) - knee) / span));
  }
  return curve;
}
