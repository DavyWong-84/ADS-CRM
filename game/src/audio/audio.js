// Synthesized sound for the whole game: no audio files, only WebAudio nodes.
//
// The file has two halves:
//   1. Voice builders (playSfx, startLoop, scheduleMusicBar, createMusicTrack, createBus).
//      They only need a BaseAudioContext and a start time, so dev/audio.html can render
//      the very same sounds through an OfflineAudioContext and measure them.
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

// A texture is a looping buffer of many small events (bubbles, ember snaps, lid taps),
// computed once per context. `paint(grain, rand)` places them: grain(at, length, wave)
// adds one event, `wave(t)` being its waveform with t in seconds from its start. An
// event that runs past the end carries on at the beginning, so the loop point sounds
// like any other moment.
function texture(ctx, name, seconds, seed, paint) {
  const cache = cacheOf(ctx);
  if (!cache[name]) {
    const sr = ctx.sampleRate;
    cache[name] = ctx.createBuffer(1, Math.floor(sr * seconds), sr);
    const data = cache[name].getChannelData(0);
    const grain = (at, length, wave) => {
      const start = Math.floor(at * sr), count = Math.floor(length * sr);
      for (let i = 0; i < count; i++) data[(start + i) % data.length] += wave(i / sr);
    };
    paint(grain, seededRandom(seed));
  }
  return cache[name];
}

const BUBBLE_SECONDS = 5.3;
const EMBER_SECONDS = 4.9;
const RATTLE_SECONDS = 4.3;

// Soup at a simmer. A bubble is a short tone whose pitch rises as it closes: "blub".
// Big ones are lower, longer and louder; about one in three is followed by a second.
function bubbleNoise(ctx) {
  return texture(ctx, 'bubbles', BUBBLE_SECONDS, 3, (grain, rand) => {
    const bubble = (at, size) => {
      const freq = 780 * Math.pow(0.4, size); // 780 Hz (small) down to 310 Hz (big)
      const ring = 5 / freq;                  // dies away in about five cycles
      const length = ring * 5;
      grain(at, length, (t) => {
        const angle = 2 * Math.PI * freq * t * (1 + 0.3 * t / length); // the pitch climbs
        // The overtones are for phone speakers: they cannot play the low note itself,
        // but the ear rebuilds it from these.
        const wave = Math.sin(angle) + 0.35 * Math.sin(2 * angle) + 0.15 * Math.sin(3 * angle);
        const shape = Math.min(1, t / 0.003) * Math.exp(-t / ring) * (1 - t / length);
        return (0.15 + 0.6 * size) * shape * wave;
      });
    };
    const bubblesPerSecond = 7;
    for (let n = 0; n < BUBBLE_SECONDS * bubblesPerSecond; n++) {
      const at = rand() * BUBBLE_SECONDS;
      const size = Math.pow(rand(), 1.6); // mostly small ones
      bubble(at, size);
      if (rand() < 0.35) bubble(at + 0.07 + rand() * 0.07, size * (0.5 + rand() * 0.4));
    }
  });
}

// Charcoal. Dry snaps, most of them faint; some come as a quick run, and now and then
// a coal splits with a pop: a bigger snap with a hollow knock under it.
function emberNoise(ctx) {
  return texture(ctx, 'embers', EMBER_SECONDS, 4, (grain, rand) => {
    const snap = (at, size) => {
      const ring = 0.0005 + 0.0025 * size; // bigger snaps last longer...
      const dull = 0.95 - 0.55 * size;     // ...and are duller
      let smooth = 0;
      grain(at, ring * 7, (t) => {
        smooth += dull * (rand() * 2 - 1 - smooth);
        return size * smooth * Math.exp(-t / ring) * (1 - t / (ring * 7));
      });
    };
    const pop = (at) => {
      const freq = 520 + rand() * 500;
      snap(at, 0.7 + rand() * 0.3);
      grain(at, 0.035, (t) => 0.5 * Math.exp(-t / 0.006) * (1 - t / 0.035) * Math.sin(2 * Math.PI * freq * t));
    };
    const snapsPerSecond = 6, popsPerSecond = 0.5;
    for (let n = 0; n < EMBER_SECONDS * snapsPerSecond; n++) {
      const at = rand() * EMBER_SECONDS;
      const size = Math.pow(rand(), 2) * 0.6 + 0.04;
      snap(at, size);
      if (rand() < 0.25) {
        for (let i = 1, next = at; i <= 2 + rand() * 3; i++) snap(next += 0.008 + rand() * 0.03, size * (0.4 + rand() * 0.5));
      }
    }
    for (let n = 0; n < EMBER_SECONDS * popsPerSecond; n++) pop(rand() * EMBER_SECONDS);
  });
}

// A bamboo lid on a steamer: lifted by the steam, it chatters back down in a few
// quick, weakening taps. Three such chatters, spread over the loop.
function rattleNoise(ctx) {
  return texture(ctx, 'rattle', RATTLE_SECONDS, 5, (grain, rand) => {
    const tap = (at, level, freq) => grain(at, 0.03, (t) => {
      const wood = Math.sin(2 * Math.PI * freq * t) + 0.4 * Math.sin(2 * Math.PI * freq * 2.76 * t);
      return level * Math.exp(-t / 0.005) * (1 - t / 0.03) * wood;
    });
    const chatters = 3;
    for (let n = 0; n < chatters; n++) {
      const freq = 620 + rand() * 200;
      let at = (n + rand() * 0.6) * RATTLE_SECONDS / chatters;
      let gap = 0.05 + rand() * 0.025, level = 0.55 + rand() * 0.45;
      for (let taps = 3 + Math.floor(rand() * 3); taps > 0; taps--) {
        tap(at, level, freq * (0.97 + rand() * 0.06));
        at += gap; gap *= 0.74; level *= 0.62; // each bounce is quicker and weaker
      }
    }
  });
}

const STRING_SECONDS = 1.5;
const STRING_LEVEL = 0.27; // RMS of a string's attack at gain 1 (its peak is then a little above 1)

// The pluck that sets a string going: one period of softened noise...
function drawPluck(data, period, seed) {
  const rand = seededRandom(seed);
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
}

// Whether one period of a pluck would be heard as a higher note than its own. Going by
// harmonics 1 to 6, which carry the pitch: when the wave they make very nearly repeats
// after half the period (the energy sits on harmonics 2, 4, 6), the ear hears a note an
// octave up; after a third of it (harmonics 3, 6), a twelfth up.
function soundsHigher(data, period) {
  const energy = [];
  for (let harmonic = 1; harmonic <= 6; harmonic++) {
    let re = 0, im = 0;
    for (let i = 0; i < period; i++) {
      const angle = 2 * Math.PI * harmonic * i / period;
      re += data[i] * Math.cos(angle);
      im += data[i] * Math.sin(angle);
    }
    energy.push(re * re + im * im);
  }
  const total = energy.reduce((sum, e) => sum + e, 0);
  // how alike the wave and itself moved on by period / parts are: 1 = the same
  const likeness = (parts) => energy.reduce((sum, e, i) => sum + e * Math.cos(2 * Math.PI * (i + 1) / parts), 0) / total;
  return likeness(2) > 0.6 || likeness(3) > 0.6;
}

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

  // Noise has a random spectrum: about one pluck in seven comes out sounding like a
  // higher note (C#5 was heard an octave up at 44.1 kHz). Such a pluck is thrown away
  // and another drawn.
  let seed = period;
  drawPluck(data, period, seed);
  for (let redraws = 0; redraws < 8 && soundsHigher(data, period); redraws++) {
    drawPluck(data, period, seed += 1000);
  }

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
      tone(k, { at, type: 'triangle', freq: 240, to: 150, dur: 0.12, gain: 0.42, attack: 0.005 });
      // A thud this low is lost on a phone speaker (measured there: 16 dB under the
      // other cues), so it also sounds its third partial, which the speaker can play.
      tone(k, { at, freq: 720, to: 450, glide: 0.12, dur: 0.1, gain: 0.16, attack: 0.005 });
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

  // Experience: quick steps up the scale, like coins poured into a jar.
  xp(k) {
    [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6].forEach((freq, i) => tone(k, { at: i * 0.07, type: 'triangle', freq, dur: 0.11, gain: 0.13 }));
  },

  // A level of the hero: a run up the strings, a bright chord, two bells on top.
  levelup(k) {
    [N.C5, N.E5, N.G5, N.C6].forEach((freq, i) => pluck(k, { at: i * 0.09, freq, dur: 0.45, gain: 0.3 }));
    [N.E5, N.G5, N.C6, N.E6].forEach((freq, i) => pluck(k, { at: 0.42 + i * 0.015, freq, dur: 1.1, gain: 0.28 }));
    bell(k, { at: 0.42, freq: N.C7, ratio: 3, index: 0.6, dur: 0.9, gain: 0.2, attack: 0.002 });
    bell(k, { at: 0.64, freq: N.E7, ratio: 3, index: 0.5, dur: 0.8, gain: 0.14, attack: 0.002 });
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

  // A hot drink poured into a cup: the stream splashes, and the note of the cup climbs
  // as it fills, with a glug or two on the way.
  pour(k) {
    noise(k, { dur: 0.42, gain: 0.75, fade: [0.05, 0.12], filter: { type: 'bandpass', freq: 520, to: 1700, q: 5 } });
    noise(k, { dur: 0.38, gain: 0.14, fade: [0.03, 0.14], filter: { type: 'bandpass', freq: 3000, q: 0.8 } });
    for (const [at, freq] of [[0.07, 560], [0.17, 760], [0.27, 1020]]) {
      tone(k, { at, freq, to: freq * 1.35, dur: 0.06, gain: 0.2, attack: 0.006 });
    }
  },

  // Something dropped into soup: a soft slap, then the "bloop" of the hole closing.
  plop(k) {
    noise(k, { dur: 0.035, gain: 0.3, attack: 0.003, filter: { type: 'lowpass', freq: 900 } });
    tone(k, { at: 0.02, freq: 330, to: 780, glide: 0.08, dur: 0.15, gain: 0.45, attack: 0.008 });
    // The octave above keeps the bloop audible on a phone speaker.
    tone(k, { at: 0.02, freq: 660, to: 1560, glide: 0.08, dur: 0.1, gain: 0.1, attack: 0.008 });
    tone(k, { at: 0.12, freq: 640, to: 980, glide: 0.04, dur: 0.07, gain: 0.18, attack: 0.005 });
    noise(k, { at: 0.02, dur: 0.12, gain: 0.08, attack: 0.01, filter: { type: 'bandpass', freq: 2600, q: 1 } });
  },

  // A cup set on its saucer: thick porcelain touches twice as it settles.
  clink(k) {
    bell(k, { freq: 1900, ratio: 1.47, index: 0.6, dur: 0.06, gain: 0.3, attack: 0.002 });
    bell(k, { at: 0.045, freq: 2550, ratio: 1.47, index: 0.5, dur: 0.11, gain: 0.26, attack: 0.002 });
    noise(k, { dur: 0.015, gain: 0.1, attack: 0.002, filter: { type: 'highpass', freq: 3500 } });
    tone(k, { type: 'triangle', freq: 520, to: 420, dur: 0.04, gain: 0.12, attack: 0.003 });
  },

  // A bamboo lid put on the steamer: hollow, woody, soft.
  lid(k) {
    tone(k, { type: 'triangle', freq: 400, to: 290, glide: 0.05, dur: 0.14, gain: 0.42, attack: 0.005 });
    tone(k, { freq: 830, to: 700, glide: 0.04, dur: 0.08, gain: 0.26, attack: 0.004 });
    noise(k, { dur: 0.045, gain: 0.4, attack: 0.004, filter: { type: 'bandpass', freq: 1100, q: 1.2 } });
    noise(k, { at: 0.01, dur: 0.1, gain: 0.05, attack: 0.02, filter: { type: 'bandpass', freq: 2400, q: 0.8 } });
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
  // A soup pot at a simmer: soft bubbles over a low murmur of rolling water. No hiss.
  boil: {
    maxAudible: 2,
    levels: [0.5, 0.4],
    build(ctx, body, when, phase) {
      const rate = 0.9 + phase * 0.2;
      const bubbles = loopingSource(ctx, bubbleNoise(ctx), when, phase, rate);
      const murmur = loopingSource(ctx, whiteNoise(ctx), when, phase, rate);
      filtered(ctx, bubbles, 'lowpass', 2200, 0.7, 1.0).connect(body);
      filtered(ctx, murmur, 'lowpass', 420, 0.7, 0.3).connect(body);
      return [bubbles, murmur, wobble(ctx, body.gain, when, 0.7 + phase * 0.5, 0.18)];
    },
  },
  // A charcoal grill: sparse dry snaps and pops over the faint breath of the embers.
  coals: {
    maxAudible: 2,
    levels: [0.75, 0.6],
    build(ctx, body, when, phase) {
      const rate = 0.9 + phase * 0.2;
      const snaps = loopingSource(ctx, emberNoise(ctx), when, phase, rate);
      const breath = loopingSource(ctx, whiteNoise(ctx), when, phase, rate);
      filtered(ctx, snaps, 'bandpass', 2400, 0.5, 1.0).connect(body);
      filtered(ctx, breath, 'bandpass', 1500, 0.6, 0.06).connect(body);
      return [snaps, breath, wobble(ctx, body.gain, when, 0.45 + phase * 0.3, 0.2)];
    },
  },
  // A bamboo steamer: a breathy hiss that swells and sinks as the steam pushes out,
  // and the lid chattering faintly on top.
  steam: {
    maxAudible: 2,
    levels: [0.3, 0.24],
    build(ctx, body, when, phase) {
      const rate = 0.9 + phase * 0.2;
      const hiss = loopingSource(ctx, whiteNoise(ctx), when, phase, rate);
      const lid = loopingSource(ctx, rattleNoise(ctx), when, phase, rate);
      filtered(ctx, hiss, 'bandpass', 1700, 1.3, 0.75).connect(body);
      filtered(ctx, lid, 'bandpass', 800, 0.7, 0.7).connect(body);
      const pulse = wobble(ctx, body.gain, when, 0.6 + phase * 0.2, 0.3);
      return [hiss, lid, pulse, wobble(ctx, body.gain, when, 0.23, 0.1)];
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

// One tune per venue, all written the same way:
//   strings  the notes the lead may use, low to high: the tune's pentatonic scale
//   lead     one text per bar, one character per eighth note: a string (0-9, a-f),
//            '-' to let the note go on, '.' for silence
//   chords   one name per bar; 'C,D' is two chords sharing the bar
//   bass     what the bass plays in a bar, as notes
//   parts    the band: each part schedules its share of one bar
//   inB      whether a bar belongs to the B section
// Every tune runs A A' B A and changes colour in B, so that it does not grate on a
// player who hears it for ten minutes.
// Lead and bass are data on purpose. leadNotes() and theme.bass() feed the instruments
// and also musicScore(), so the notes dev/audio.html checks against the key are the
// notes that sound.

const SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 'F#4' -> Hz (equal temperament, A4 = 440).
function hz(note) {
  const steps = SEMITONE[note[0]] + (note[1] === '#' ? 1 : 0) + 12 * Number(note.slice(-1)) - 57;
  return 440 * Math.pow(2, steps / 12);
}
const notes = (text) => text.split(' ').map(hz);

// Seconds from the bar line to `pos` (in beats, 0..4). A swing above 0.5 makes every
// off-beat eighth late: the lazy lilt of the kopitiam, the bounce of the dai chow.
function beatTime(theme, pos) {
  const beat = Math.floor(pos), part = pos - beat;
  const swung = part < 0.5 ? part * 2 * theme.swing : theme.swing + (part * 2 - 1) * (1 - theme.swing);
  return (beat + swung) * 60 / theme.bpm;
}

// One bar of the lead as notes { at, len, freq }; `at` and `len` are in beats.
function leadNotes(theme, bar) {
  const text = theme.lead[bar];
  const step = 4 / text.length;
  const line = [];
  let held = null;
  [...text].forEach((char, slot) => {
    if (char === '-') { if (held) held.len += step; return; }
    held = char === '.' ? null : { at: slot * step, len: step, freq: theme.strings[parseInt(char, 16)] };
    if (held) line.push(held);
  });
  return line;
}

// The chord sounding at `pos` in a bar.
function chordAt(theme, bar, pos) {
  const names = theme.chords[bar].split(',');
  return names[pos >= 2 && names.length > 1 ? 1 : 0];
}

/* The band's instruments (the lead of the night market is the guzheng `pluck`). */

function bassNote(k, at, freq, dur, gain) {
  tone(k, { at, type: 'triangle', freq, dur, gain, attack: 0.012, filter: { type: 'lowpass', freq: 500 } });
  // The octave above is what a phone speaker actually plays back.
  tone(k, { at, freq: freq * 2, dur: dur * 0.8, gain: gain * 0.5, attack: 0.012 });
}

// Plucked double bass: the buzz of the string dies away before the note does.
function walkingBassNote(k, at, freq, dur, gain) {
  const closing = { type: 'lowpass', freq: 1300, to: 380, q: 1 };
  tone(k, { at, type: 'sawtooth', freq, dur, gain, attack: 0.008, filter: closing });
}

// Accordion: two reeds ten cents apart beat slowly against each other. The second is
// much the weaker: at equal strength the note itself drops out on every beat (measured),
// a wobble where a shimmer is wanted.
function reedNote(k, at, freq, dur, gain) {
  const mellow = { type: 'lowpass', freq: 1900 };
  for (const [tuning, share] of [[1, 0.8], [1.006, 0.2]]) {
    tone(k, { at, type: 'sawtooth', freq: freq * tuning, dur, gain: gain * share, fade: [0.04, 0.09], filter: mellow });
  }
}

// A chord across the strings, low to high, a few milliseconds apart.
function strum(k, at, strings, dur, gain) {
  strings.forEach((freq, i) => pluck(k, { at: at + i * 0.015, freq, dur, gain }));
}

function woodBlock(k, at, freq, gain) {
  tone(k, { at, type: 'triangle', freq: freq * 1.04, to: freq, glide: 0.02, dur: 0.06, gain, attack: 0.002 });
  tone(k, { at, freq: freq * 2.4, dur: 0.03, gain: gain * 0.3, attack: 0.002 });
}

// A whisper of shaker, or the tip of a stick on a small cymbal.
function tick(k, at, gain) {
  noise(k, { at, dur: 0.045, gain, attack: 0.004, filter: { type: 'highpass', freq: 6500 } });
}

// Wire brushes on a snare: `dur` long it is a sweep across the skin, short a tap.
function brush(k, at, dur, gain) {
  const skin = { type: 'bandpass', freq: 2600, q: 0.8 };
  if (dur > 0.2) noise(k, { at, dur, gain, fade: [dur * 0.45, dur * 0.5], filter: skin });
  else noise(k, { at, dur, gain, attack: 0.004, filter: skin });
}

// Festive drum (堂鼓): a low skin with enough knock to come through a phone speaker.
function drum(k, at, gain) {
  tone(k, { at, freq: 210, to: 120, glide: 0.1, dur: 0.24, gain, attack: 0.004 });
  noise(k, { at, dur: 0.06, gain: gain * 0.7, attack: 0.003, filter: { type: 'lowpass', freq: 1200 } });
}

// Small cymbals (镲) clashed together, with a small gong ringing under them.
function crash(k, at, gain) {
  noise(k, { at, dur: 0.5, gain, attack: 0.003, filter: { type: 'bandpass', freq: 5200, q: 0.9 } });
  bell(k, { at, freq: 330, ratio: 1.48, index: 1.6, dur: 0.9, gain: gain * 0.8, attack: 0.004 });
}

/* 路边炒档: a night-market groove in D major pentatonic (the usual guzheng tuning).
   Four-bar sections; B thins out and climbs, the last bar comes home to D. */
const HAWKER = {
  key: 'D', bpm: 96, swing: 0.5,
  strings: notes('D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5 D6'),
  lead: [
    '5-653-2-', '4-542-4-', '5-457-6-', '6-36----',
    '5-658-7-', '7-542-4-', '5-457-86', '6--36---',
    '8--75---', '7--53---', '8--75-78', '9--86---',
    '5-653-2-', '4-542-4-', '5-457-6-', '5--35---',
  ],
  chords: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A', 'G', 'D', 'G', 'A', 'D', 'Bm', 'G', 'D'],
  roots: { D: notes('D3 A3'), Bm: notes('B2 F#3'), G: notes('G2 D3'), A: notes('A2 E3') }, // [root, fifth]
  inB: (bar) => bar >= 8 && bar < 12,

  // Long root, a push before beat 3, the fifth on 3 (just root and fifth in B).
  bass(bar) {
    const [root, fifth] = HAWKER.roots[HAWKER.chords[bar]];
    const busy = !HAWKER.inB(bar);
    return [
      { at: 0, len: 1.4, freq: root, gain: 0.4 },
      busy && { at: 1.5, len: 0.45, freq: root, gain: 0.27 },
      { at: 2, len: 1.2, freq: fifth, gain: 0.34 },
      busy && bar % 2 === 1 && { at: 3.5, len: 0.45, freq: root, gain: 0.24 },
    ].filter(Boolean);
  },

  parts: {
    // Notes on the beat are a touch louder; the one on beat 3 slides up into pitch,
    // the pressed-string ornament that makes a guzheng sound like one.
    lead(k, bar) {
      for (const note of leadNotes(HAWKER, bar)) {
        const onBeat = note.at % 1 === 0;
        pluck(k, { at: beatTime(HAWKER, note.at), freq: note.freq, dur: 1.1, gain: onBeat ? 0.8 : 0.62, bend: note.at === 2 ? 0.965 : 0 });
      }
      if (bar === 11) { // B ends with a run up the strings, back into the A section
        HAWKER.strings.slice(3, 9).forEach((freq, i) => pluck(k, { at: beatTime(HAWKER, 3) + i * 0.07, freq, dur: 0.6, gain: 0.36 }));
      }
    },
    // A soft low strum of root and fifth every other bar.
    strum(k, bar) {
      const [root, fifth] = HAWKER.roots[HAWKER.chords[bar]];
      if (bar % 2 === 1) return;
      pluck(k, { at: 0, freq: root * 2, dur: 1.3, gain: 0.3 });
      pluck(k, { at: 0.03, freq: fifth * 2, dur: 1.3, gain: 0.24 });
    },
    bass(k, bar) {
      for (const note of HAWKER.bass(bar)) bassNote(k, beatTime(HAWKER, note.at), note.freq, note.len * 60 / HAWKER.bpm, note.gain);
    },
    // Wood blocks per sixteenth note (h = high, l = low), and a whisper of shaker.
    percussion(k, bar) {
      const wood = HAWKER.inB(bar) ? '----h-------h---' : bar % 4 === 3 ? '--l-h--l--l-h-hh' : '--l-h--l--l-h---';
      [...wood].forEach((char, slot) => {
        if (char === 'h') woodBlock(k, beatTime(HAWKER, slot / 4), 1150, 0.42);
        if (char === 'l') woodBlock(k, beatTime(HAWKER, slot / 4), 820, 0.3);
      });
      // leaning on the off-beats gives the sway
      for (let slot = 0; slot < 8; slot++) tick(k, beatTime(HAWKER, slot / 2), slot % 2 === 1 ? 0.16 : 0.08);
    },
  },
};

/* 茶室: a sunny, unhurried morning in G major pentatonic. An accordion sings over
   off-beat strums and wire brushes; in B the strings take the tune and the accordion
   only holds the chords. Eight-bar sections. */
const KOPITIAM = {
  key: 'G', bpm: 84, swing: 0.6,
  strings: notes('D4 E4 G4 A4 B4 D5 E5 G5 A5 B5'),
  lead: [
    '4-56--54', '2---..34', '6-78--76', '5-----..', '4-56--54', '2---..56', '7-6-5-3-', '4-----..',
    '4-56--54', '2---..34', '6-78--76', '8---..65', '4-56--78', '9---8-7-', '6-7-6-5-', '5-4-2---',
    '6---7-6-', '5---..45', '6---7-8-', '8---6-5-', '4-56--54', '6-78--76', '8---6---', '5---..23',
    '4-56--54', '2---..34', '6-78--76', '8---..65', '4-56--78', '9---8-7-', '6-7-6-5-', '5-4-2---',
  ],
  chords: [
    'G', 'Em', 'C', 'D', 'G', 'Em', 'C,D', 'G',
    'G', 'Em', 'C', 'D', 'G', 'Em', 'C,D', 'G',
    'C', 'G', 'C', 'D', 'Em', 'C', 'Am', 'D',
    'G', 'Em', 'C', 'D', 'G', 'Em', 'C,D', 'G',
  ],
  roots: { G: notes('G2 D3'), Em: notes('E3 B2'), C: notes('C3 G2'), D: notes('D3 A2'), Am: notes('A2 E3') }, // [root, fifth]
  voicings: { G: notes('B3 D4 G4'), Em: notes('B3 E4 G4'), C: notes('C4 E4 G4'), D: notes('A3 D4 F#4'), Am: notes('A3 C4 E4') },
  inB: (bar) => bar >= 16 && bar < 24,

  // Two in a bar: the root, then the fifth (or the root of the bar's second chord).
  bass(bar) {
    const [first, second] = KOPITIAM.chords[bar].split(',').map((name) => KOPITIAM.roots[name]);
    return [
      { at: 0, len: 1.6, freq: first[0], gain: 0.36 },
      { at: 2, len: 1.4, freq: second ? second[0] : first[1], gain: 0.3 },
    ];
  },

  parts: {
    // The accordion plays each note for its written length, less a breath before the next.
    lead(k, bar) {
      for (const note of leadNotes(KOPITIAM, bar)) {
        const at = beatTime(KOPITIAM, note.at);
        if (KOPITIAM.inB(bar)) pluck(k, { at, freq: note.freq, dur: 1.2, gain: 0.8, bend: note.len >= 2 ? 0.97 : 0 });
        else reedNote(k, at, note.freq, beatTime(KOPITIAM, note.at + note.len) - at - 0.03, 0.32);
      }
    },
    // Strummed on two and four. In B the accordion holds them instead, half a bar each.
    chords(k, bar) {
      for (const beat of [1, 3]) {
        const chord = KOPITIAM.voicings[chordAt(KOPITIAM, bar, beat)];
        if (!KOPITIAM.inB(bar)) { strum(k, beatTime(KOPITIAM, beat), chord, 0.7, 0.2); continue; }
        const from = beatTime(KOPITIAM, beat - 1), to = beatTime(KOPITIAM, beat + 1);
        for (const freq of chord.slice(1)) reedNote(k, from, freq, to - from - 0.03, 0.09);
      }
    },
    bass(k, bar) {
      for (const note of KOPITIAM.bass(bar)) bassNote(k, beatTime(KOPITIAM, note.at), note.freq, note.len * 60 / KOPITIAM.bpm, note.gain);
    },
    // A sweep on every beat, a tap on two and four, a ghost of a tap before one and three.
    brushes(k, bar) {
      for (let beat = 0; beat < 4; beat++) {
        brush(k, beatTime(KOPITIAM, beat), 0.5, 0.11);
        if (beat % 2 === 1) brush(k, beatTime(KOPITIAM, beat), 0.07, 0.32);
        else if (bar % 2 === 1 || beat === 2) brush(k, beatTime(KOPITIAM, beat + 1.5), 0.05, 0.14);
      }
    },
  },
};

/* 大炒: a lively evening out in A major pentatonic, a little faster and fuller than the
   night market. The strings play a swung riff with small bells on the strong beats,
   the bass walks, a stick rides on a small cymbal, and drum and cymbals mark the end
   of every eight-bar section. B is the bridge: longer notes over D, A, Bm, E. */
const DAICHOW = {
  key: 'A', bpm: 108, swing: 0.62,
  strings: notes('E4 F#4 A4 B4 C#5 E5 F#5 A5 B5 C#6 E6'),
  lead: [
    '4-56-54-', '2--42---', '3-45-43-', '3--53---', '4-56-54-', '7--67---', '6-54-34-', '2-----..',
    '4-56-54-', '2--42---', '3-45-43-', '3--53-56', '7-87-65-', '4--54---', '3-45-65-', '5-7---..',
    '6---7-6-', '5-6-7---', '5---7-5-', '4-5-4---', '6---5-3-', '3-4-6---', '5-5-65-3', '3568----',
    '7-87-65-', '4--54---', '3-45-43-', '3--53---', '4-56-54-', '7--67---', '6-54-34-', '2-----..',
  ],
  chords: [
    'A', 'F#m', 'Bm', 'E', 'A', 'F#m', 'Bm,E', 'A',
    'A', 'F#m', 'Bm', 'E', 'A', 'F#m', 'Bm,E', 'A',
    'D', 'D', 'A', 'A', 'Bm', 'Bm', 'E', 'E',
    'A', 'F#m', 'Bm', 'E', 'A', 'F#m', 'Bm,E', 'A',
  ],
  voicings: { A: notes('C#4 E4 A4'), 'F#m': notes('C#4 F#4 A4'), Bm: notes('B3 D4 F#4'), E: notes('B3 E4 G#4'), D: notes('D4 F#4 A4') },
  // The walking bass: one character per beat, a note of the A major scale. Beats one
  // and three land on notes of the chord, the last note of a bar leads into the next.
  bassStrings: notes('E2 F#2 G#2 A2 B2 C#3 D3 E3 F#3 G#3 A3 B3 C#4'),
  walk: [
    '3579', '8753', '4686', '79b9', 'a757', '8753', '4679', 'a757',
    '3579', '8753', '4686', '79b9', 'a757', '8753', '4679', 'a7a3',
    '68a8', '6787', 'a975', '3575', '4568', '4868', '789b', '7b97',
    '3579', '8753', '4686', '79b9', 'a757', '8753', '4679', 'a757',
  ],
  inB: (bar) => bar >= 16 && bar < 24,

  bass(bar) {
    return [...DAICHOW.walk[bar]].map((char, beat) => (
      { at: beat, len: 0.9, freq: DAICHOW.bassStrings[parseInt(char, 16)], gain: beat % 2 ? 0.34 : 0.4 }
    ));
  },

  parts: {
    // A small bell an octave up doubles the notes on beats one and three.
    lead(k, bar) {
      for (const note of leadNotes(DAICHOW, bar)) {
        const at = beatTime(DAICHOW, note.at);
        pluck(k, { at, freq: note.freq, dur: 1.0, gain: note.at % 1 === 0 ? 0.8 : 0.62, bend: note.len >= 1.5 ? 0.965 : 0 });
        if (note.at % 2 === 0) bell(k, { at, freq: note.freq * 2, index: 0.5, dur: 0.4, gain: 0.1, attack: 0.003 });
      }
    },
    // Short chords: on one and the "and" of two in the A sections, on two and four in B.
    chords(k, bar) {
      for (const pos of DAICHOW.inB(bar) ? [1, 3] : [0, 1.5]) {
        strum(k, beatTime(DAICHOW, pos), DAICHOW.voicings[chordAt(DAICHOW, bar, pos)], 0.4, 0.2);
      }
    },
    bass(k, bar) {
      for (const note of DAICHOW.bass(bar)) walkingBassNote(k, beatTime(DAICHOW, note.at), note.freq, note.len * 60 / DAICHOW.bpm, note.gain);
    },
    percussion(k, bar) {
      const at = (pos) => beatTime(DAICHOW, pos);
      // The swing ride: ding, ding-a, ding, ding-a.
      for (const [pos, gain] of [[0, 0.09], [1, 0.16], [1.5, 0.08], [2, 0.09], [3, 0.16], [3.5, 0.08]]) tick(k, at(pos), gain);
      woodBlock(k, at(1), 1150, 0.3);
      woodBlock(k, at(2.5), 820, 0.24);
      // 咚咚锵: two drum beats close each section, cymbals and gong open the next.
      if (bar % 8 === 7) { drum(k, at(2), 0.4); drum(k, at(3), 0.5); }
      if (bar % 8 === 0) crash(k, 0, 0.3);
    },
  },
};

/* 酒楼: a banquet hall in the evening, red and gold, in C major pentatonic. Slower and
   warmer than the dai chow: the strings sing in long notes, doubled an octave below,
   over rolled chords; a soft gong opens every eight-bar section and wood blocks mark
   two and four. In B the tune sinks into the middle strings and the blocks rest. */
const RESTAURANT = {
  key: 'C', bpm: 80, swing: 0.5,
  strings: notes('C4 D4 E4 G4 A4 C5 D5 E5 G5 A5 C6'),
  lead: [
    '7-8-765-', '4--54-3-', '4-5-654-', '6---3---', '7-8-987-', '5--76-5-', '6-4-3-6-', '5-----..',
    '7-8-765-', '4--54-3-', '4-5-654-', '6---3-67', '8-7-898-', '7--87-6-', '4-6-6-3-', '5---3-..',
    '4---5-4-', '3---2-3-', '4-6-5-4-', '6-----34', '5--45-7-', '5-6-4---', '6---4-6-', '3-4-6-78',
    '7-8-765-', '4--54-3-', '4-5-654-', '6---3---', '7-8-987-', '5--76-5-', '6-4-3-6-', '5-----..',
  ],
  chords: [
    'C', 'Am', 'F', 'G', 'C', 'Am', 'Dm,G', 'C',
    'C', 'Am', 'F', 'G', 'C', 'Am', 'Dm,G', 'C',
    'F', 'C', 'F', 'G', 'Am', 'F', 'Dm', 'G',
    'C', 'Am', 'F', 'G', 'C', 'Am', 'Dm,G', 'C',
  ],
  roots: { C: notes('C3 G2'), Am: notes('A2 E3'), F: notes('F3 C3'), G: notes('G2 D3'), Dm: notes('D3 A2') }, // [root, fifth]
  voicings: { C: notes('C4 E4 G4'), Am: notes('A3 C4 E4'), F: notes('A3 C4 F4'), G: notes('B3 D4 G4'), Dm: notes('A3 D4 F4') },
  inB: (bar) => bar >= 16 && bar < 24,

  // Two in a bar, unhurried: the root, then the fifth (or the root of the bar's second chord).
  bass(bar) {
    const [first, second] = RESTAURANT.chords[bar].split(',').map((name) => RESTAURANT.roots[name]);
    return [
      { at: 0, len: 1.8, freq: first[0], gain: 0.38 },
      { at: 2, len: 1.6, freq: second ? second[0] : first[1], gain: 0.3 },
    ];
  },

  parts: {
    // Notes of a beat or longer are doubled an octave below: that is what makes the
    // tune sound grand. The longest slide up into pitch.
    lead(k, bar) {
      for (const note of leadNotes(RESTAURANT, bar)) {
        const at = beatTime(RESTAURANT, note.at);
        pluck(k, { at, freq: note.freq, dur: 1.5, gain: note.at % 1 === 0 ? 0.8 : 0.62, bend: note.len >= 2 ? 0.97 : 0 });
        if (note.len >= 1) pluck(k, { at, freq: note.freq / 2, dur: 1.5, gain: 0.3 });
      }
    },
    // A chord rolled across the strings on one, and on three where the harmony moves.
    chords(k, bar) {
      const twice = RESTAURANT.inB(bar) || RESTAURANT.chords[bar].includes(',');
      for (const beat of twice ? [0, 2] : [0]) {
        strum(k, beatTime(RESTAURANT, beat), RESTAURANT.voicings[chordAt(RESTAURANT, bar, beat)], 1.6, 0.22);
      }
    },
    bass(k, bar) {
      for (const note of RESTAURANT.bass(bar)) bassNote(k, beatTime(RESTAURANT, note.at), note.freq, note.len * 60 / RESTAURANT.bpm, note.gain);
    },
    // A soft gong opens every section; wood blocks on two and four, resting in B.
    percussion(k, bar) {
      if (bar % 8 === 0) bell(k, { freq: 196, ratio: 1.48, index: 1.4, dur: 2.4, gain: 0.3, attack: 0.008 });
      if (RESTAURANT.inB(bar)) return;
      woodBlock(k, beatTime(RESTAURANT, 1), 820, 0.2);
      woodBlock(k, beatTime(RESTAURANT, 3), 620, 0.16);
    },
  },
};

const THEMES = { hawker: HAWKER, kopitiam: KOPITIAM, daichow: DAICHOW, restaurant: RESTAURANT };

export const MUSIC_THEMES = Object.keys(THEMES);

// What a theme is made of, for dev/audio.html: key, tempo, length, and bar by bar the
// chords, the lead and the bass. A note is { at, len, freq, time }: `at` and `len` in
// beats, `time` in seconds after the bar line (the swing is in it).
export function musicScore(name) {
  const theme = THEMES[name];
  const bars = theme.lead.map((_, bar) => bar);
  const timed = (note) => ({ at: note.at, len: note.len, freq: note.freq, time: beatTime(theme, note.at) });
  return {
    key: theme.key, bpm: theme.bpm, swing: theme.swing, bars: bars.length, barSeconds: 240 / theme.bpm,
    parts: Object.keys(theme.parts),
    chords: theme.chords,
    lead: bars.map((bar) => leadNotes(theme, bar).map(timed)),
    bass: bars.map((bar) => theme.bass(bar).map(timed)),
  };
}

// Schedule one bar of a theme starting at `when`. `parts` picks instruments by name
// (see musicScore().parts); leave it out to hear the whole band.
export function scheduleMusicBar(ctx, dest, name, bar, when, parts) {
  const theme = THEMES[name];
  const k = makeKit(ctx, dest, when);
  for (const part of parts || Object.keys(theme.parts)) theme.parts[part](k, bar);
}

const THEME_FADE = 1; // seconds for one tune to give way to another

// The music as a running thing: it knows which bar comes next and when. The live
// engine calls fill() from a timer; dev/audio.html calls it to render a change of theme.
export function createMusicTrack(ctx, dest, when) {
  // Two decks, like a DJ's: the next tune starts on the idle one, so each can have
  // its own fade.
  const decks = [ctx.createGain(), ctx.createGain()];
  for (const deck of decks) deck.connect(dest);
  let live = 0, theme = null, bar = 0, next = when;

  // Schedule every bar that starts before `until`, playing the theme `wanted`. If
  // another tune is playing it finishes its bar first: the change comes on the bar
  // line, the old tune's last notes ringing out under the first bar of the new one.
  // `from` is the present: bars that should have started before it are not played late.
  // Returns the bars it scheduled, as { theme, bar, when }.
  function fill(from, until, wanted) {
    const scheduled = [];
    if (next < from) next = from + 0.05;
    while (next < until) {
      if (theme && theme !== wanted) {
        decks[live].gain.setTargetAtTime(0, next, THEME_FADE / 4);
        live = 1 - live;
        decks[live].gain.setValueAtTime(0, next);
        decks[live].gain.setTargetAtTime(1, next, THEME_FADE / 4);
        bar = 0;
      }
      theme = wanted;
      // Move on before scheduling: if a bar fails half-way it must not be retried
      // on every call, stacking copies of its first notes.
      const playing = { theme, bar, when: next };
      bar = (bar + 1) % THEMES[theme].lead.length;
      next += 240 / THEMES[theme].bpm;
      scheduled.push(playing);
      scheduleMusicBar(ctx, decks[live], playing.theme, playing.bar, playing.when);
    }
    return scheduled;
  }
  return { fill };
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
  let themeWanted = 'hawker';
  const loopsWanted = {};
  const loopVoices = {};
  for (const name of LOOP_NAMES) { loopsWanted[name] = new Set(); loopVoices[name] = new Map(); }

  const voices = [];       // one-shots still sounding: { out, end }
  const lastPlayed = {};   // name -> context time
  let session = null;      // the music currently playing: { out, track, timer }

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

  // Also how a change of theme takes effect: the track switches on its next bar line.
  function musicTick() {
    const now = ctx.currentTime;
    session.track.fill(now, now + MUSIC_LOOKAHEAD, themeWanted);
  }

  function startMusic() {
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.setTargetAtTime(1, now, 0.5);
    out.connect(bus.music);
    session = { out, track: createMusicTrack(ctx, out, now + 0.1), timer: setInterval(quiet(musicTick), MUSIC_TICK_MS) };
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

  // `theme` is optional and remembered: music(true) alone plays the last one asked for
  // (the night market at first). A name that is not a theme changes nothing.
  function music(on, theme) {
    if (MUSIC_THEMES.includes(theme)) themeWanted = theme;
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
