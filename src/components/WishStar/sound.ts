/**
 * Synthesized sound, so the library ships no audio files. Two layers:
 *  - take-off: a rising sparkle and an airy whoosh that sweeps up
 *  - landing: a soft chime with a body, and a shimmer on top
 * A "golden" star plays a longer, brighter arpeggio.
 *
 * Everything is best-effort: if the browser refuses audio, the star simply
 * stays quiet. The `schedule*` functions take any AudioContext, so they can
 * be rendered offline (see the tests).
 */

type Ctx = BaseAudioContext;

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  context ??= new Ctor();
  if (context.state === "suspended") void context.resume();
  return context;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** One output per sound: a gentle compressor, so it is loud but never harsh. */
function output(ac: Ctx, volume: number): AudioNode {
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 24;
  comp.ratio.value = 6;
  comp.attack.value = 0.003;
  comp.release.value = 0.25;
  const level = ac.createGain();
  level.gain.value = clamp01(volume) * 1.7;
  // A soft limiter at the very end: whatever stacks up, it never clips.
  const limiter = ac.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 511.5 - 1) * 1.6);
  limiter.curve = curve;
  comp.connect(level).connect(limiter).connect(ac.destination);
  return comp;
}

function tone(
  ac: Ctx,
  out: AudioNode,
  freq: number,
  at: number,
  length: number,
  level: number,
  type: OscillatorType = "sine",
) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(Math.max(level, 0.0002), at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** Filtered noise that sweeps upwards: the sound of something fast. */
function whoosh(ac: Ctx, out: AudioNode, at: number, length: number, level: number) {
  const frames = Math.max(1, Math.floor(ac.sampleRate * length));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(500, at);
  filter.frequency.exponentialRampToValueAtTime(4200, at + length);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + length * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(at);
}

/** Take-off: sparkle while it charges up, whoosh as it leaves. */
export function scheduleLaunch(ac: Ctx, volume: number, golden = false, at = ac.currentTime) {
  const out = output(ac, volume);
  [1318.5, 1568, 1975.5, 2637].forEach((f, i) =>
    tone(ac, out, f, at + i * 0.07, 0.28, 0.5, "triangle"),
  );
  whoosh(ac, out, at + 0.2, 0.9, 0.55);
  if (golden) {
    [659.3, 784, 987.8, 1318.5].forEach((f, i) =>
      tone(ac, out, f, at + 0.1 + i * 0.09, 0.4, 0.3),
    );
  }
}

/** Landing: a soft chime with some body, and a shimmer on top. */
export function scheduleArrive(ac: Ctx, volume: number, golden = false, at = ac.currentTime) {
  const out = output(ac, volume);
  if (golden) {
    // Many notes stack up, so each one is quieter to stay clear of clipping.
    [1046.5, 1318.5, 1568, 2093, 2637, 3136].forEach((f, i) =>
      tone(ac, out, f, at + i * 0.08, 0.6, 0.26),
    );
    [1046.5, 1318.5, 1568, 2093].forEach((f) => tone(ac, out, f, at + 0.5, 1.6, 0.24));
    [3136, 3951, 4186].forEach((f, i) => tone(ac, out, f, at + 0.55 + i * 0.07, 0.5, 0.12, "triangle"));
    return;
  }
  [1046.5, 1318.5, 1568].forEach((f) => tone(ac, out, f, at, 1.1, 0.45));
  tone(ac, out, 2093, at + 0.02, 0.7, 0.22, "triangle");
  tone(ac, out, 261.6, at, 0.35, 0.3); // a little body underneath
  [2637, 3136, 3951].forEach((f, i) => tone(ac, out, f, at + 0.05 + i * 0.06, 0.4, 0.16, "triangle"));
}

export function playLaunchSound(volume: number, golden = false) {
  try {
    const ac = getContext();
    if (ac) scheduleLaunch(ac, volume, golden, ac.currentTime + 0.01);
  } catch {
    /* audio is optional */
  }
}

export function playArriveSound(volume: number, golden = false) {
  try {
    const ac = getContext();
    if (ac) scheduleArrive(ac, volume, golden, ac.currentTime + 0.01);
  } catch {
    /* audio is optional */
  }
}

/** Plays the user's own sound file. */
export function playUrlSound(url: string, volume: number) {
  try {
    const audio = new Audio(url);
    audio.volume = clamp01(volume);
    void audio.play().catch(() => undefined);
  } catch {
    /* audio is optional */
  }
}
