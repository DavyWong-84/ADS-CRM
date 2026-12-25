// Synthesized sound for the whole game: no audio files, only WebAudio nodes.
//
// The file has two halves:
//   1. Voice builders (playSfx, startLoop, scheduleMusicBar, createBus). They only need a
//      BaseAudioContext and a start time, so dev/audio.html can render the very same
//      sounds through an OfflineAudioContext and measure them.
//   2. createAudio(): the live engine the game talks to (see "audio.js" in game/types.js).
//
// Levels: every recipe below is written so that one sound peaks around 0.3-0.6 at the
// output. The limiter in createBus only has to work when several sounds pile up.

/* ------------------------------------------------------------------ levels */

// The limiter in createBus adds make-up gain (x1.63 with its settings, measured);
// this cancels it, so a recipe's gain value is the level that reaches the speaker.
const MASTER_LEVEL = 0.615;
// Music sits about 12 dB under the effects so it never masks a cue.
const MUSIC_LEVEL = 0.15;
const MAX_VOICES = 12;
// The same cue twice within this time is one event reported twice (two woks in the
// same frame); playing both would only double the volume.
const MIN_REPEAT_GAP = 0.04;

/* ------------------------------------------------------- per-context caches */

const caches = new WeakMap();

function cacheOf(ctx) {
  let cache = caches.get(ctx);
  if (!cache) { cache = { strings: new Map() }; caches.set(ctx, cache); }
  return cache;
}

// Small seeded generator: buffers come out the same on every run, which keeps the
// measurements in dev/audio.html comparable between runs.
function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WHITE_SECONDS = 2.3;
const CRACKLE_SECONDS = 3.7;

// White noise loops without a seam by nature: every sample is unrelated to the last.
function whiteNoise(ctx) {
  const cache = cacheOf(ctx);
  if (!cache.white) {
    cache.white = ctx.createBuffer(1, Math.floor(ctx.sampleRate * WHITE_SECONDS), ctx.sampleRate);
    const data = cache.white.getChannelData(0);
    const rand = seededRandom(1);
    for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
  }
  return cache.white;
}

// Oil spitting: sparse, tiny noise bursts of random size. The last 30 ms stay empty so
// no burst is cut off where the buffer loops.
function crackleNoise(ctx) {
  const cache = cacheOf(ctx);
  if (!cache.crackle) {
    const sr = ctx.sampleRate;
    cache.crackle = ctx.createBuffer(1, Math.floor(sr * CRACKLE_SECONDS), sr);
    const data = cache.crackle.getChannelData(0);
    const rand = seededRandom(2);
    const popsPerSecond = 16;
    const lastStart = data.length - Math.floor(sr * 0.03);
    for (let n = 0; n < CRACKLE_SECONDS * popsPerSecond; n++) {
      const start = Math.floor(rand() * lastStart);
      const length = Math.floor(sr * (0.002 + rand() * 0.006));
      const size = Math.pow(rand(), 3); // mostly small pops, a big one now and then
      for (let i = 0; i < length; i++) {
        const fade = Math.sin(Math.PI * i / length); // rounded burst: no hard edge
        data[start + i] += (rand() * 2 - 1) * size * fade * fade;
      }
    }
  }
  return cache.crackle;
}

const STRING_SECONDS = 1.5;
const STRING_LEVEL = 0.27; // RMS of a string's attack at gain 1 (its peak is then a little above 1)

// A plucked string (Karplus-Strong), rendered once per pitch. A feedback delay built
// from nodes cannot be shorter than one render block (about 3 ms, i.e. below 344 Hz),
// so the string is computed into a buffer instead.
// Returns the buffer and the playbackRate that puts it exactly on `freq`.
function stringBuffer(ctx, freq) {
  const strings = cacheOf(ctx).strings;
  const key = Math.round(freq * 4);
  if (strings.has(key)) return strings.get(key);

  const sr = ctx.sampleRate;
  const period = Math.max(2, Math.round(sr / freq));
  const data = new Float32Array(Math.floor(sr * STRING_SECONDS));
  const rand = seededRandom(period);

  // The pluck: one period of softened noise...
  let smooth = 0, mean = 0;
  for (let i = 0; i < period; i++) {
    smooth += 0.5 * (rand() * 2 - 1 - smooth);
    data[i] = smooth;
    mean += smooth / period;
  }
  for (let i = 0; i < period; i++) data[i] -= mean;
  // ...picked close to the bridge, which hollows out some harmonics: the nasal,
  // bright colour of a guzheng rather than a harp.
  const pick = Math.max(1, Math.round(period * 0.18));
  for (let i = period - 1; i >= pick; i--) data[i] -= data[i - pick];

  // The string: each trip around loses a little, the highs first. `damping` is how
  // much of the neighbouring sample is mixed in: more = duller, shorter ring.
  const damping = 0.15;
  const ringSeconds = 2.2;
  const loss = Math.pow(0.001, 1 / (freq * ringSeconds));
  for (let i = period + 1; i < data.length; i++) {
    data[i] = loss * ((1 - damping) * data[i - period] + damping * data[i - period - 1]);
  }

  // Every string gets the same loudness over its first 50 ms. Scaling by the peak
  // instead would leave some notes of a melody up to 5 dB louder than others.
  const head = Math.floor(sr * 0.05);
  let power = 0;
  for (let i = 0; i < head; i++) power += data[i] * data[i];
  const scale = STRING_LEVEL / Math.sqrt(power / head);
  const buffer = ctx.createBuffer(1, data.length, sr);
  const out = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) out[i] = data[i] * scale;

  // The damping mix delays the loop by a fraction of a sample: the true period.
  const string = { buffer, tune: freq * (period + damping) / sr };
  strings.set(key, string);
  return string;
}

/* --------------------------------------------------------------- envelopes */

// Struck or plucked: fast rise, exponential decay, true silence at the end.
function strike(param, t, dur, peak, attack = 0.004) {
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(peak, t + Math.min(attack, dur * 0.3));
  param.exponentialRampToValueAtTime(peak * 0.01, t + dur * 0.9);
  param.linearRampToValueAtTime(0, t + dur);
}

// Blown or sustained: fade in, hold, fade out.
function swell(param, t, dur, peak, fadeIn, fadeOut) {
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(peak, t + fadeIn);
  param.setValueAtTime(peak, t + dur - fadeOut);
  param.linearRampToValueAtTime(0, t + dur);
}

/* -------------------------------------------------------------- primitives */

// A "kit" is where a recipe plays: context, output node, start time, pitch factor.
// `end` grows as parts are added, so the caller knows how long the sound lasts.
//
// Options shared by all primitives:
//   at      seconds after the start of the sound (default 0)
//   dur     length in seconds
//   gain    peak level
//   attack  rise time of the struck envelope (default 4 ms)
//   fade    [in, out] seconds: use the sustained envelope instead of the struck one
//   filter  { type, freq, to?, q? }: a filter in front of the envelope; `to` sweeps it

function makeKit(ctx, out, t0, rate = 1) {
  return { ctx, out, t0, rate, end: t0 };
}

// Shared tail of every primitive: source -> [filter] -> envelope -> output.
function finish(k, source, o) {
  const t = k.t0 + (o.at || 0);
  const amp = k.ctx.createGain();
  if (o.fade) swell(amp.gain, t, o.dur, o.gain, o.fade[0], o.fade[1]);
  else strike(amp.gain, t, o.dur, o.gain, o.attack);

  let node = source;
  if (o.filter) {
    const filter = k.ctx.createBiquadFilter();
    filter.type = o.filter.type;
    filter.Q.value = o.filter.q || 0.7;
    filter.frequency.setValueAtTime(o.filter.freq * k.rate, t);
    if (o.filter.to) filter.frequency.exponentialRampToValueAtTime(o.filter.to * k.rate, t + o.dur);
    node.connect(filter);
    node = filter;
  }
  node.connect(amp);
  amp.connect(k.out);
  source.stop(t + o.dur + 0.02);
  // Unhook finished parts ourselves: the music alone adds a dozen of them a second,
  // and not every browser is quick to collect what is still wired to the output.
  source.onended = () => amp.disconnect();
  k.end = Math.max(k.end, t + o.dur);
}

// Plain oscillator. Extra options: freq, to (glide target), glide (seconds, default dur), type.
function tone(k, o) {
  const t = k.t0 + (o.at || 0);
  const osc = k.ctx.createOscillator();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.freq * k.rate, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to * k.rate, t + (o.glide || o.dur));
  osc.start(t);
  finish(k, osc, o);
}

// Filtered white noise: whooshes, hisses, clicks.
function noise(k, o) {
  const source = k.ctx.createBufferSource();
  source.buffer = whiteNoise(k.ctx);
  source.loop = true;
  // A different stretch of noise each time, so repeated cues are not carbon copies.
  source.start(k.t0 + (o.at || 0), Math.random() * WHITE_SECONDS);
  finish(k, source, o);
}

// Metal and glass (FM): the modulation dies away faster than the note, so the strike
// is bright and the ring is pure. A whole-number `ratio` gives a chime, a crooked one
// a clang or a gong. Extra options: freq, ratio, index (brightness of the strike).
function bell(k, o) {
  const t = k.t0 + (o.at || 0);
  const freq = o.freq * k.rate;
  const ratio = o.ratio || 2;
  const carrier = k.ctx.createOscillator();
  const modulator = k.ctx.createOscillator();
  const depth = k.ctx.createGain();
  carrier.frequency.setValueAtTime(freq, t);
  modulator.frequency.setValueAtTime(freq * ratio, t);
  const swing = freq * ratio * (o.index ?? 1);
  depth.gain.setValueAtTime(swing, t);
  depth.gain.exponentialRampToValueAtTime(swing * 0.05, t + o.dur * 0.6);
  modulator.connect(depth);
  depth.connect(carrier.frequency);
  modulator.start(t);
  modulator.stop(t + o.dur + 0.02);
  carrier.start(t);
  finish(k, carrier, o);
}

// Plucked string (guzheng). Extra options: freq, bend (start pitch factor, e.g. 0.96
// to slide up into the note the way a player presses the string).
function pluck(k, o) {
  const t = k.t0 + (o.at || 0);
  const { buffer, tune } = stringBuffer(k.ctx, o.freq);
  const source = k.ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.setValueAtTime(tune * k.rate * (o.bend || 1), t);
  if (o.bend) source.playbackRate.exponentialRampToValueAtTime(tune * k.rate, t + 0.09);
  source.start(t);
  // The string decays by itself; the envelope only rounds the start and the cut-off.
  finish(k, source, { fade: [0.002, o.dur * 0.4], ...o });
}

/* ----------------------------------------------------------------- recipes */

// Note frequencies used below (Hz).
const N = {
  G4: 392.0, A4: 440.0, C5: 523.25, D5: 587.33, E5: 659.26, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, C7: 2093.0, E7: 2637.02,
};

const SFX = {
  // Soft wooden tick: tapping a tray.
  tap(k) {
    tone(k, { type: 'triangle', freq: 880, to: 600, dur: 0.07, gain: 0.5, attack: 0.003 });
    noise(k, { dur: 0.025, gain: 0.3, attack: 0.002, filter: { type: 'bandpass', freq: 2200, q: 2 } });
  },

  // Plop into the wok, then the oil answers.
  add(k) {
    tone(k, { freq: 400, to: 170, glide: 0.07, dur: 0.12, gain: 0.5 });
    noise(k, { at: 0.03, dur: 0.33, gain: 0.5, attack: 0.02, filter: { type: 'bandpass', freq: 4500, q: 0.6 } });
  },

  // Dull double thud: "that does not go in there".
  reject(k) {
    for (const at of [0, 0.13]) {
      tone(k, { at, type: 'triangle', freq: 240, to: 150, dur: 0.12, gain: 0.45, attack: 0.005 });
      noise(k, { at, dur: 0.07, gain: 0.4, attack: 0.005, filter: { type: 'lowpass', freq: 700 } });
    }
  },

  // The wok flips (whoosh) and the spatula lands on its rim (clang).
  toss(k) {
    noise(k, { dur: 0.3, gain: 0.34, fade: [0.13, 0.15], filter: { type: 'bandpass', freq: 500, to: 2600, q: 1.2 } });
    bell(k, { at: 0.17, freq: 760, ratio: 2.76, index: 1.4, dur: 0.26, gain: 0.24 });
    bell(k, { at: 0.17, freq: 1740, ratio: 1.41, index: 0.9, dur: 0.14, gain: 0.1 });
    noise(k, { at: 0.17, dur: 0.03, gain: 0.12, attack: 0.002, filter: { type: 'highpass', freq: 4000 } });
  },

  // Plate set down on the counter, then a small rising chime.
  serve(k) {
    bell(k, { freq: 2350, ratio: 1.52, index: 0.8, dur: 0.09, gain: 0.22, attack: 0.002 });
    bell(k, { at: 0.012, freq: 3500, ratio: 1.3, index: 0.5, dur: 0.07, gain: 0.1, attack: 0.002 });
    bell(k, { at: 0.09, freq: N.C6, index: 0.8, dur: 0.24, gain: 0.28 });
    bell(k, { at: 0.2, freq: N.G6, index: 0.8, dur: 0.36, gain: 0.28 });
  },

  // Ka-ching: two tones, the second one rings.
  coin(k) {
    tone(k, { type: 'triangle', freq: N.B5, dur: 0.09, gain: 0.32 });
    tone(k, { freq: N.B5 * 2, dur: 0.07, gain: 0.12 });
    tone(k, { at: 0.075, type: 'triangle', freq: N.E6, dur: 0.36, gain: 0.34 });
    tone(k, { at: 0.075, freq: N.E6 * 2, dur: 0.3, gain: 0.13 });
  },

  // Bright pentatonic run upward: a perfectly timed serve.
  perfect(k) {
    const run = [N.G5, N.A5, N.C6, N.D6, N.E6, N.G6];
    run.forEach((freq, i) => {
      const last = i === run.length - 1;
      bell(k, { at: i * 0.065, freq, index: 1.2, dur: last ? 0.42 : 0.28, gain: last ? 0.3 : 0.22 });
    });
  },

  // Hiss of scorched food with a sinking tone under it.
  burn(k) {
    noise(k, { dur: 0.9, gain: 0.22, attack: 0.03, filter: { type: 'highpass', freq: 2600 } });
    tone(k, { type: 'triangle', freq: 340, to: 130, dur: 0.6, gain: 0.26, fade: [0.02, 0.35] });
  },

  // Clatter of scraps going into the bin.
  trash(k) {
    const hits = [[0, 1900, 0.65], [0.07, 2700, 0.47], [0.12, 1400, 0.55], [0.21, 2300, 0.34], [0.29, 1700, 0.21]];
    for (const [at, freq, gain] of hits) {
      noise(k, { at, dur: 0.06, gain, attack: 0.002, filter: { type: 'bandpass', freq, q: 3 } });
      bell(k, { at, freq: freq * 0.45, ratio: 2.3, index: 2, dur: 0.06, gain: gain * 0.5, attack: 0.002 });
    }
  },

  // Bicycle bell, two flicks: a customer walks up.
  arrive(k) {
    for (const at of [0, 0.13]) {
      bell(k, { at, freq: N.C7, ratio: 2.41, index: 0.9, dur: 0.5, gain: 0.24, attack: 0.002 });
      // A second partial a few Hz off makes the ring shimmer like a real bell.
      tone(k, { at, freq: N.C7 + 9, dur: 0.45, gain: 0.08 });
    }
  },

  // Cheerful two notes, each scooped up a little like a spoken "mm-hm!".
  happy(k) {
    tone(k, { type: 'triangle', freq: N.E5 * 0.96, to: N.E5, glide: 0.03, dur: 0.14, gain: 0.36, attack: 0.008 });
    tone(k, { at: 0.11, type: 'triangle', freq: N.A5 * 0.96, to: N.A5, glide: 0.03, dur: 0.22, gain: 0.38, attack: 0.008 });
    tone(k, { at: 0.11, freq: N.A5 * 2, dur: 0.16, gain: 0.08 });
  },

  // Low grumble: two rough tones a third apart beat against each other.
  angry(k) {
    const muffled = { type: 'lowpass', freq: 900 };
    tone(k, { type: 'sawtooth', freq: 110, to: 78, dur: 0.42, gain: 0.24, fade: [0.03, 0.16], filter: muffled });
    tone(k, { type: 'sawtooth', freq: 139, to: 98, dur: 0.42, gain: 0.2, fade: [0.03, 0.16], filter: muffled });
    noise(k, { dur: 0.36, gain: 0.18, fade: [0.03, 0.2], filter: { type: 'lowpass', freq: 500 } });
  },

  // Gong, then the fire roars up: 镬气全开.
  fever(k) {
    bell(k, { freq: 196, ratio: 1.48, index: 2.2, dur: 1.15, gain: 0.4, attack: 0.006 });
    bell(k, { freq: 392, ratio: 2.74, index: 1.2, dur: 0.7, gain: 0.14, attack: 0.006 });
    const rising = { type: 'bandpass', freq: 350, to: 5200, q: 1.1 };
    noise(k, { at: 0.1, dur: 0.95, gain: 0.5, fade: [0.7, 0.22], filter: rising });
  },

  // The fire settles: soft falling tone.
  feverEnd(k) {
    tone(k, { freq: 700, to: 300, dur: 0.6, gain: 0.24, fade: [0.03, 0.4] });
    tone(k, { type: 'triangle', freq: 1400, to: 600, dur: 0.5, gain: 0.06, fade: [0.03, 0.35] });
  },

  // Sparkling ping. play('star', { rate }) pitches the 2nd and 3rd star up.
  star(k) {
    bell(k, { freq: N.G6, ratio: 3, index: 0.6, dur: 0.5, gain: 0.32, attack: 0.002 });
    [2349, 3136, 3951].forEach((freq, i) => tone(k, { at: 0.03 + i * 0.04, freq, dur: 0.14, gain: 0.09 }));
  },

  // Level cleared: a guzheng sweep up the strings into a ringing chord.
  win(k) {
    [N.G4, N.A4, N.C5, N.D5, N.E5, N.G5].forEach((freq, i) => pluck(k, { at: i * 0.055, freq, dur: 0.5, gain: 0.3 }));
    [N.C5, N.E5, N.G5, N.C6].forEach((freq, i) => {
      pluck(k, { at: 0.35 + i * 0.012, freq, dur: 0.8, gain: 0.3, bend: i === 1 ? 0.96 : 0 });
    });
  },

  // Level failed: gentle steps down, nothing harsh.
  lose(k) {
    [N.E5, N.D5, N.C5, N.A4].forEach((freq, i) => {
      const last = i === 3;
      tone(k, { at: i * 0.24, type: 'triangle', freq, dur: last ? 0.46 : 0.4, gain: 0.3, attack: 0.02 });
      tone(k, { at: i * 0.24, freq: freq * 2, dur: 0.25, gain: 0.05, attack: 0.02 });
    });
  },

  // UI button: shorter and purer than the wooden `tap`.
  click(k) {
    tone(k, { freq: 1500, to: 1150, dur: 0.05, gain: 0.4, attack: 0.002 });
    noise(k, { dur: 0.02, gain: 0.12, attack: 0.002, filter: { type: 'highpass', freq: 3000 } });
  },

  // Cash register: key clack, drawer thump, bell.
  buy(k) {
    noise(k, { dur: 0.05, gain: 0.4, attack: 0.002, filter: { type: 'bandpass', freq: 3200, q: 1.5 } });
    tone(k, { type: 'triangle', freq: 230, to: 150, dur: 0.09, gain: 0.34 });
    bell(k, { at: 0.07, freq: N.E7, ratio: 1.5, index: 0.7, dur: 0.5, gain: 0.26, attack: 0.002 });
    bell(k, { at: 0.07, freq: 3951, index: 0.4, dur: 0.35, gain: 0.09, attack: 0.002 });
  },

  // Soft double buzz: not enough coins, locked level.
  error(k) {
    const muffled = { type: 'lowpass', freq: 1100 };
    for (const at of [0, 0.12]) {
      tone(k, { at, type: 'square', freq: 185, dur: 0.1, gain: 0.2, fade: [0.012, 0.03], filter: muffled });
    }
  },
};

export const SFX_NAMES = Object.keys(SFX);

// Build one effect at time `when` into `dest`. `rate` shifts its pitch (1 = as written).
// Returns { out, end }: the voice's own gain node and the context time it falls silent.
export function playSfx(ctx, dest, name, when, rate = 1) {
  const out = ctx.createGain();
  out.connect(dest);
  const kit = makeKit(ctx, out, when, rate);
  SFX[name](kit);
  return { out, end: kit.end };
}

/* ------------------------------------------------------------------- loops */

function loopingSource(ctx, buffer, when, phase, rate) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.playbackRate.value = rate;
  source.start(when, phase * buffer.duration);
  return source;
}

function filtered(ctx, source, type, freq, q, gain) {
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const level = ctx.createGain();
  level.gain.value = gain;
  source.connect(filter);
  filter.connect(level);
  return level;
}

// Slow wobble on a gain: fire and oil are never perfectly steady.
function wobble(ctx, param, when, hz, depth) {
  const lfo = ctx.createOscillator();
  lfo.frequency.value = hz;
  const amount = ctx.createGain();
  amount.gain.value = depth;
  lfo.connect(amount);
  amount.connect(param);
  lfo.start(when);
  return lfo;
}

// levels[n - 1] is the level of each voice when n are audible: more woks are louder,
// but not n times louder.
const LOOPS = {
  // Frying: a bright hiss plus oil crackle.
  sizzle: {
    maxAudible: 3,
    levels: [0.22, 0.18, 0.155],
    build(ctx, body, when, phase) {
      const rate = 0.9 + phase * 0.2;
      const hiss = loopingSource(ctx, whiteNoise(ctx), when, phase, rate);
      const pops = loopingSource(ctx, crackleNoise(ctx), when, phase, rate);
      filtered(ctx, hiss, 'bandpass', 3600, 0.7, 0.5).connect(body);
      filtered(ctx, pops, 'bandpass', 3800, 0.6, 0.9).connect(body);
      const slow = wobble(ctx, body.gain, when, 2.3 + phase, 0.14);
      const fast = wobble(ctx, body.gain, when, 5.9, 0.08);
      return [hiss, pops, slow, fast];
    },
  },
  // 镬气全开: a low roaring fire. The 1 kHz band is there for phone speakers, which
  // cannot reproduce the low rumble on its own.
  fever: {
    maxAudible: 1,
    levels: [0.45],
    build(ctx, body, when, phase) {
      const roar = loopingSource(ctx, whiteNoise(ctx), when, phase, 1);
      filtered(ctx, roar, 'lowpass', 420, 0.8, 1.0).connect(body);
      filtered(ctx, roar, 'bandpass', 1000, 0.9, 0.22).connect(body);
      return [roar, wobble(ctx, body.gain, when, 4.3, 0.2), wobble(ctx, body.gain, when, 7.1, 0.12)];
    },
  },
};

export const LOOP_NAMES = Object.keys(LOOPS);

// Start one loop voice, silent. `phase` (0..1) picks where in the noise it starts and
// detunes it slightly, so several woks do not play the same noise in step.
// Returns { setAudible(count, when), stop(when) }; both move with a short fade.
// `count` is how many voices of this loop are audible, this one included.
export function startLoop(ctx, dest, name, when, phase = 0) {
  const { levels, build } = LOOPS[name];
  const body = ctx.createGain();   // wobbled by the LFOs
  const fader = ctx.createGain();  // start / stop fades and the mix level
  fader.gain.setValueAtTime(0, when);
  body.connect(fader);
  fader.connect(dest);
  const sources = build(ctx, body, when, phase);
  return {
    setAudible(count, at) { fader.gain.setTargetAtTime(levels[count - 1], at, 0.04); },
    stop(at) {
      fader.gain.setTargetAtTime(0, at, 0.05);
      // 0.4 s is eight time constants: far below hearing when the sources cut off.
      for (const source of sources) source.stop(at + 0.4);
      sources[0].onended = () => fader.disconnect();
    },
  };
}

/* ------------------------------------------------------------------- music */

// A night-market groove in D major pentatonic (the usual guzheng tuning), 16 bars:
// A A' B A''. B thins out and climbs, the last bar comes home to D so the loop closes.
const BPM = 96;
const BEAT = 60 / BPM;
export const MUSIC_BAR_SECONDS = BEAT * 4;
export const MUSIC_BARS = 16;

// D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5 D6: the melody strings, addressed 0-9 and 'a'.
const STRINGS = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.26, 739.99, 880.0, 987.77, 1174.66];

// One character per eighth note: a string index, or '-' to let the last note ring.
const MELODY = [
  '5-653-2-', '4-542-4-', '5-457-6-', '6-36----',
  '5-658-7-', '7-542-4-', '5-457-86', '6--36---',
  '8--75---', '7--53---', '8--75-78', '9--86---',
  '5-653-2-', '4-542-4-', '5-457-6-', '5--35---',
];
const inSectionB = (bar) => bar >= 8 && bar < 12;
const SWEEP_BAR = 11; // ends with a run up the strings back into the A section

// Bass: [root, fifth] per bar, following D - Bm - G - A.
const CHORD = { D: [146.83, 220.0], B: [123.47, 185.0], G: [98.0, 146.83], A: [110.0, 164.81] };
const CHORDS = 'DBGADBGAGDGADBGD';

// Wood block per sixteenth note: h = high block, l = low block.
const WOOD_MAIN = '--l-h--l--l-h---';
const WOOD_FILL = '--l-h--l--l-h-hh'; // every fourth bar
const WOOD_THIN = '----h-------h---'; // section B

function bassNote(k, at, freq, beats, gain) {
  const dur = BEAT * beats;
  tone(k, { at, type: 'triangle', freq, dur, gain, attack: 0.012, filter: { type: 'lowpass', freq: 500 } });
  // The octave above is what a phone speaker actually plays back.
  tone(k, { at, freq: freq * 2, dur: dur * 0.8, gain: gain * 0.5, attack: 0.012 });
}

function woodBlock(k, at, freq, gain) {
  tone(k, { at, type: 'triangle', freq: freq * 1.04, to: freq, glide: 0.02, dur: 0.06, gain, attack: 0.002 });
  tone(k, { at, freq: freq * 2.4, dur: 0.03, gain: gain * 0.3, attack: 0.002 });
}

// Schedule one bar (0..MUSIC_BARS-1) of the groove starting at `when`.
export function scheduleMusicBar(ctx, dest, bar, when) {
  const k = makeKit(ctx, dest, when);
  const eighth = BEAT / 2, sixteenth = BEAT / 4;
  const thin = inSectionB(bar);

  // Melody. Notes on the beat are a touch louder; the one on beat 3 slides up into
  // pitch, the pressed-string ornament that makes a guzheng sound like one.
  [...MELODY[bar]].forEach((char, slot) => {
    if (char === '-') return;
    const freq = STRINGS[parseInt(char, 16)];
    const onBeat = slot % 2 === 0;
    pluck(k, { at: slot * eighth, freq, dur: 1.1, gain: onBeat ? 0.8 : 0.62, bend: slot === 4 ? 0.965 : 0 });
  });
  if (bar === SWEEP_BAR) {
    [3, 4, 5, 6, 7, 8].forEach((string, i) => {
      pluck(k, { at: BEAT * 3 + i * 0.07, freq: STRINGS[string], dur: 0.6, gain: 0.36 });
    });
  }

  // Accompaniment: a soft low strum of root and fifth every other bar.
  const [root, fifth] = CHORD[CHORDS[bar]];
  if (bar % 2 === 0) {
    pluck(k, { at: 0, freq: root * 2, dur: 1.3, gain: 0.3 });
    pluck(k, { at: 0.03, freq: fifth * 2, dur: 1.3, gain: 0.24 });
  }

  // Bass: long root, a push before beat 3, the fifth on 3 (just root and fifth in B).
  bassNote(k, 0, root, 1.4, 0.4);
  if (!thin) bassNote(k, eighth * 3, root, 0.45, 0.27);
  bassNote(k, eighth * 4, fifth, 1.2, 0.34);
  if (!thin && bar % 2 === 1) bassNote(k, eighth * 7, root, 0.45, 0.24);

  // Percussion: wood blocks and a whisper of shaker on the eighths.
  const wood = thin ? WOOD_THIN : bar % 4 === 3 ? WOOD_FILL : WOOD_MAIN;
  [...wood].forEach((char, slot) => {
    if (char === 'h') woodBlock(k, slot * sixteenth, 1150, 0.42);
    if (char === 'l') woodBlock(k, slot * sixteenth, 820, 0.3);
  });
  for (let slot = 0; slot < 8; slot++) {
    const gain = slot % 2 === 1 ? 0.16 : 0.08; // leaning on the off-beats gives the sway
    noise(k, { at: slot * eighth, dur: 0.045, gain, attack: 0.004, filter: { type: 'highpass', freq: 6500 } });
  }
}

/* --------------------------------------------------------------------- bus */

// The mixer: sfx and music buses -> master -> limiter -> speakers.
export function createBus(ctx) {
  const sfx = ctx.createGain();
  const music = ctx.createGain();
  music.gain.value = MUSIC_LEVEL;
  const master = ctx.createGain();
  master.gain.value = MASTER_LEVEL;
  // Acts as a limiter: a sum below about 0.6 passes untouched, anything louder is
  // held near 0.8 (the node looks ahead, so even a sudden pile-up does not overshoot).
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 2;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  sfx.connect(master);
  music.connect(master);
  master.connect(limiter);
  limiter.connect(ctx.destination);
  return { sfx, music };
}

/* ------------------------------------------------------------- live engine */

const MUSIC_LOOKAHEAD = 0.6;   // seconds of music kept scheduled ahead of the clock
const MUSIC_TICK_MS = 200;
const WAKE_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];

export function createAudio() {
  let ctx = null;
  let bus = null;
  let unavailable = false;

  // What the game asked for. It is remembered even before unlock() and while muted,
  // and `sync` turns it into sound whenever that becomes possible.
  const enabled = { sfx: true, music: true };
  let musicWanted = false;
  const loopsWanted = {};
  const loopVoices = {};
  for (const name of LOOP_NAMES) { loopsWanted[name] = new Set(); loopVoices[name] = new Map(); }

  const voices = [];       // one-shots still sounding: { out, end }
  const lastPlayed = {};   // name -> context time
  let session = null;      // the music currently playing: { out, bar, nextTime, timer }

  // Sound is decoration: whatever goes wrong in here must never break the game.
  const quiet = (fn) => (...args) => {
    try { return fn(...args); } catch { return undefined; }
  };

  function resume() {
    if (ctx.state !== 'running' && !document.hidden) Promise.resolve(ctx.resume()).catch(() => {});
  }

  function onVisibility() {
    // A hidden page gets no frames, so the game stands still: freeze all sound with
    // it. The music carries on from the same note when the player comes back.
    if (document.hidden) Promise.resolve(ctx.suspend()).catch(() => {});
    else resume();
  }

  function unlock() {
    if (unavailable) return;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      try {
        const created = new Context({ latencyHint: 'interactive' });
        bus = createBus(created);
        ctx = created;
      } catch {
        unavailable = true;
        return;
      }
      document.addEventListener('visibilitychange', quiet(onVisibility));
      // Only a gesture may start a context, and phones suspend it again at will (a
      // call, the app switcher), so every later gesture checks. A touch only counts
      // as a gesture when the finger lifts, hence the "up" events.
      for (const type of WAKE_EVENTS) window.addEventListener(type, quiet(resume), { capture: true, passive: true });
      sync();
    }
    resume();
  }

  function syncLoops() {
    const now = ctx.currentTime;
    for (const name of LOOP_NAMES) {
      const { maxAudible } = LOOPS[name];
      const live = loopVoices[name];
      // Oldest keys win: a fourth wok stays silent until one of the first three stops.
      const audible = enabled.sfx ? [...loopsWanted[name]].slice(0, maxAudible) : [];
      for (const [key, voice] of live) {
        if (!audible.includes(key)) { voice.stop(now); live.delete(key); }
      }
      for (const key of audible) {
        if (!live.has(key)) live.set(key, startLoop(ctx, bus.sfx, name, now, Math.random()));
        live.get(key).setAudible(audible.length, now);
      }
    }
  }

  function musicTick() {
    const now = ctx.currentTime;
    // If the timer was starved, skip ahead instead of firing a burst of late notes.
    if (session.nextTime < now) session.nextTime = now + 0.05;
    while (session.nextTime < now + MUSIC_LOOKAHEAD) {
      // Move on before scheduling: if a bar fails half-way it must not be retried
      // on every tick, stacking copies of its first notes.
      const { bar, nextTime } = session;
      session.bar = (bar + 1) % MUSIC_BARS;
      session.nextTime = nextTime + MUSIC_BAR_SECONDS;
      scheduleMusicBar(ctx, session.out, bar, nextTime);
    }
  }

  function startMusic() {
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.setTargetAtTime(1, now, 0.5);
    out.connect(bus.music);
    session = { out, bar: 0, nextTime: now + 0.1, timer: setInterval(quiet(musicTick), MUSIC_TICK_MS) };
    musicTick();
  }

  function stopMusic() {
    const { out, timer } = session;
    session = null;
    clearInterval(timer);
    // Notes already scheduled keep playing into this fading gain; each start gets a
    // fresh gain, so a quick off-on never overlaps two copies of the tune.
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    setTimeout(() => out.disconnect(), 2000);
  }

  // Make what is sounding match what is wanted. Callers only come here when
  // something changed, so nothing is rescheduled frame after frame.
  function sync() {
    if (!ctx) return;
    bus.sfx.gain.setTargetAtTime(enabled.sfx ? 1 : 0, ctx.currentTime, 0.02);
    syncLoops();
    const musicOn = musicWanted && enabled.music;
    if (musicOn && !session) startMusic();
    if (!musicOn && session) stopMusic();
  }

  function play(name, opts) {
    if (!ctx || !enabled.sfx || document.hidden || !SFX[name]) return;
    const now = ctx.currentTime;
    // A context that has not started yet (clock at 0) is about to: the cue waits for
    // it. One that was stopped later would replay every missed cue at once on waking.
    if (ctx.state !== 'running' && now > 0) return;
    if (now - (lastPlayed[name] ?? -1) < MIN_REPEAT_GAP) return;
    lastPlayed[name] = now;

    for (let i = voices.length - 1; i >= 0; i--) {
      if (voices[i].end < now) { voices[i].out.disconnect(); voices.splice(i, 1); }
    }
    if (voices.length >= MAX_VOICES) {
      // Too many at once: the oldest gives way so the newest cue is still heard.
      const oldest = voices.shift();
      oldest.out.gain.setTargetAtTime(0, now, 0.015);
      setTimeout(() => oldest.out.disconnect(), 150);
    }
    const rate = Math.min(4, Math.max(0.25, Number(opts?.rate) || 1));
    voices.push(playSfx(ctx, bus.sfx, name, now, rate));
  }

  function setLoop(name, key, on) {
    const wanted = loopsWanted[name];
    // The game may repeat this every frame for every wok: only a change does work.
    if (!wanted || wanted.has(key) === !!on) return;
    if (on) wanted.add(key); else wanted.delete(key);
    sync();
  }

  function music(on) {
    if (musicWanted === !!on) return;
    musicWanted = !!on;
    sync();
  }

  function setEnabled(flags) {
    const sfx = typeof flags?.sfx === 'boolean' ? flags.sfx : enabled.sfx;
    const musicFlag = typeof flags?.music === 'boolean' ? flags.music : enabled.music;
    if (sfx === enabled.sfx && musicFlag === enabled.music) return;
    enabled.sfx = sfx;
    enabled.music = musicFlag;
    sync();
  }

  return {
    unlock: quiet(unlock),
    play: quiet(play),
    setLoop: quiet(setLoop),
    music: quiet(music),
    setEnabled: quiet(setEnabled),
  };
}
