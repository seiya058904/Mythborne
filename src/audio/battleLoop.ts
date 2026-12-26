// Enter on the first downbeat. At the end of the sustained chord, blend back
// into it before the silence and unrelated audio at 163s.
const DOWNBEAT = 9.11;
const OUT = 161.26;
const BLEND = .072;

/** Process the decoded battle buffer once, before any source acquires it.
 * The last sample leads into loopStart. No timer, re-encoding or second copy. */
export function prepareBattleLoop(buffer: AudioBuffer) {
  const hz = buffer.sampleRate;
  const end = Math.round(OUT * hz);
  const start = Math.round((DOWNBEAT + BLEND / 2) * hz);
  const span = Math.round(BLEND * hz);
  if (buffer.length < end || span < 2) return;
  for (let channel = 0; channel < buffer.numberOfChannels; ++channel) {
    const pcm = buffer.getChannelData(channel);
    for (let i = 0; i < span; ++i) {
      const angle = Math.PI / 2 * i / (span - 1);
      const write = end - span + i;
      pcm[write] = pcm[write] * Math.cos(angle) + pcm[start - span + i] * Math.sin(angle);
    }
  }
  return {entry: DOWNBEAT - .01, loopStart: start / hz, loopEnd: end / hz};
}
