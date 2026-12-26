// The sound of the game: recordings (assets/sound), played through WebAudio.
//
//   effects.mp3   every short effect and the sounds of cooking, one after the other; audio/sprite.js says where
//   <tune>.mp3    one tune for the menus and one for each venue
// All of it is made by tools/sound (effects.py, music.py); the music was written for this game.
//
// createAudio() is the engine the game talks to (see "audio.js" in game/types.js). Sound is decoration:
// a file that does not come, or a phone without WebAudio, leaves the game silent and otherwise as it is.
import { KNOCK_AT, SHOTS, LOOP_CUTS } from './sprite.js';

/* ------------------------------------------------------------------ levels */

const EFFECTS_LEVEL = 2;
const MUSIC_LEVEL = 0.6;       // the tunes lie about 10 dB under the effects
const MASTER_LEVEL = 0.615;    // cancels the make-up gain of the limiter (x1.63 with its settings, measured)
const MAX_VOICES = 12;
// The same cue twice within this time is one event reported twice (two woks in the
// same frame); playing both would only double the volume.
const MIN_REPEAT_GAP = 0.04;
// While one of these plays the music steps back, for so many seconds.
const DUCKS = { win: 2.3, lose: 1.8, levelup: 2, fever: 1.1 };

// levels[n - 1] is the level of each voice when n are audible: more woks are louder, but not n times louder.
const LOOPS = {
  sizzle: { levels: [0.8, 0.64, 0.55] },
  boil: { levels: [0.9, 0.7] },
  coals: { levels: [1, 0.8] },
  steam: { levels: [0.9, 0.7] },
  fever: { levels: [0.9] },
};

/* ------------------------------------------------------------------- tunes */

// Length of each tune in seconds. A file holds a little of its end before it and of its beginning after
// it: any stretch of exactly this length goes round without a seam, wherever the decoder starts counting.
export const TUNES = { home: 80, hawker: 73.846145, kopitiam: 76.8, daichow: 82.758617, restaurant: 72 };
const TUNE_EDGE = 0.6;
const TUNE_FADE = 1.2;         // seconds for one tune to give way to another

export const SFX_NAMES = Object.keys(SHOTS);
export const LOOP_NAMES = Object.keys(LOOPS);
export const MUSIC_THEMES = Object.keys(TUNES);
export const soundUrl = (name) => new URL(`../../assets/sound/${name}.mp3`, import.meta.url).href;

// Safari knew only the form with callbacks for a long time.
export const decode = (ctx, bytes) => new Promise((resolve, reject) => {
  const promise = ctx.decodeAudioData(bytes, resolve, reject);
  if (promise && promise.catch) promise.catch(reject);
});

// Seconds of silence the decoder put before the effects: the file begins with a knock at a known place.
export function lateBy(buffer) {
  const data = buffer.getChannelData(0), end = Math.floor(0.3 * buffer.sampleRate);
  let top = 0;
  for (let i = 0; i < end; i++) top = Math.max(top, Math.abs(data[i]));
  for (let i = 0; i < end; i++) if (Math.abs(data[i]) > top * 0.5) return i / buffer.sampleRate - KNOCK_AT;
  return 0;
}

/* --------------------------------------------------------------------- bus */

// The mixer: effects and music -> master -> limiter -> speakers.
export function createBus(ctx) {
  const sfx = ctx.createGain(), music = ctx.createGain(), master = ctx.createGain();
  sfx.gain.value = EFFECTS_LEVEL;
  music.gain.value = MUSIC_LEVEL;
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

const WAKE_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];

export function createAudio() {
  let ctx = null;
  let bus = null;
  let unavailable = false;

  // What the game asked for. It is remembered even before unlock() and while muted,
  // and `sync` turns it into sound whenever that becomes possible.
  const enabled = { sfx: true, music: true };
  let musicWanted = false;
  let tuneWanted = 'home';
  const loopsWanted = {}, loopVoices = {};
  for (const name of LOOP_NAMES) { loopsWanted[name] = new Set(); loopVoices[name] = new Map(); }

  let effects = null;      // { buffer, late } once decoded
  const voices = [];       // one-shots still sounding: { out, source, end }
  const lastPlayed = {};   // name -> context time
  let playing = null;      // the tune on: { name, source, out, from, at }
  let coming = null;       // the name of the tune being fetched
  const places = {};       // where each tune was left, in seconds: it goes on from there

  const quiet = (fn) => (...args) => {
    try { return fn(...args); } catch { return undefined; }
  };

  /* ---------------------------------------------------------------- files */

  const files = new Map();       // name -> promise of its bytes; one that failed is asked for again next time
  function bytesOf(name) {
    if (!files.has(name)) {
      files.set(name, fetch(soundUrl(name)).then((res) => {
        if (!res.ok) throw new Error(`${name}: ${res.status}`);
        return res.arrayBuffer();
      }).catch((err) => { files.delete(name); throw err; }));
    }
    return files.get(name);
  }
  // decoding takes the bytes away, so it gets a copy
  const bufferOf = (name) => bytesOf(name).then((bytes) => decode(ctx, bytes.slice(0)));

  function loadEffects() {
    if (effects || !enabled.sfx) return;
    if (!ctx) { bytesOf('effects').catch(() => {}); return; }
    if (loadEffects.busy) return;
    loadEffects.busy = true;
    bufferOf('effects').then((buffer) => {
      effects = { buffer, late: lateBy(buffer) };
      files.delete('effects');
      syncLoops();
    }).catch(() => {}).then(() => { loadEffects.busy = false; });
  }

  /* ---------------------------------------------------------------- waking */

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

  /* --------------------------------------------------------- cooking loops */

  function startLoop(name, now) {
    const [start, length] = LOOP_CUTS[name], from = start + effects.late;
    const source = ctx.createBufferSource(), out = ctx.createGain();
    source.buffer = effects.buffer;
    source.loop = true;
    source.loopStart = from;
    source.loopEnd = from + length;
    source.playbackRate.value = 0.94 + Math.random() * 0.12;       // two woks do not hiss in step
    out.gain.value = 0;
    source.connect(out).connect(bus.sfx);
    source.start(now, from + Math.random() * length * 0.9);
    return { source, out };
  }

  function syncLoops() {
    if (!ctx || !effects) return;
    const now = ctx.currentTime;
    for (const name of LOOP_NAMES) {
      const { levels } = LOOPS[name], live = loopVoices[name];
      // Oldest keys win: a fourth wok stays silent until one of the first three stops.
      const audible = enabled.sfx ? [...loopsWanted[name]].slice(0, levels.length) : [];
      for (const [key, voice] of live) {
        if (audible.includes(key)) continue;
        voice.out.gain.setTargetAtTime(0, now, 0.06);
        voice.source.stop(now + 0.5);
        live.delete(key);
      }
      for (const key of audible) {
        if (!live.has(key)) live.set(key, startLoop(name, now));
        live.get(key).out.gain.setTargetAtTime(levels[audible.length - 1], now, 0.07);
      }
    }
  }

  /* ----------------------------------------------------------------- music */

  function leaveTune(fade) {
    if (!playing) return;
    const { name, source, out, from, at } = playing, now = ctx.currentTime;
    places[name] = (at + Math.max(0, now - from)) % TUNES[name];
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(0, now, fade / 4);
    source.stop(now + fade * 1.5);
    playing = null;
  }

  function startTune(name, buffer) {
    leaveTune(TUNE_FADE);
    const now = ctx.currentTime, at = places[name] || 0, source = ctx.createBufferSource(), out = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = TUNE_EDGE / 2;
    source.loopEnd = TUNE_EDGE / 2 + TUNES[name];
    out.gain.setValueAtTime(0, now);
    out.gain.setTargetAtTime(1, now, at ? 0.35 : 0.04);
    source.connect(out).connect(bus.music);
    source.start(now, TUNE_EDGE + at);
    playing = { name, source, out, from: now, at };
  }

  function syncMusic() {
    const wanted = musicWanted && enabled.music ? tuneWanted : null;
    if (!ctx) { if (wanted) bytesOf(wanted).catch(() => {}); return; }
    if (!wanted) { leaveTune(0.8); return; }
    if (playing?.name === wanted || coming === wanted) return;
    coming = wanted;
    bufferOf(wanted).then((buffer) => {
      if (coming !== wanted) return;         // something else was asked for meanwhile
      coming = null;
      if (musicWanted && enabled.music && tuneWanted === wanted && playing?.name !== wanted) startTune(wanted, buffer);
    }).catch(() => { if (coming === wanted) coming = null; });
  }

  // Make what is sounding match what is wanted. Callers only come here when
  // something changed, so nothing is done frame after frame.
  function sync() {
    loadEffects();
    if (ctx) {
      bus.sfx.gain.setTargetAtTime(enabled.sfx ? EFFECTS_LEVEL : 0, ctx.currentTime, 0.02);
      syncLoops();
    }
    syncMusic();
  }

  /* -------------------------------------------------------------- one-shots */

  function play(name, opts) {
    if (!ctx || !effects || !enabled.sfx || document.hidden || !SHOTS[name]) return;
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
      oldest.source.stop(now + 0.1);
    }
    const [start, length] = SHOTS[name], source = ctx.createBufferSource(), out = ctx.createGain();
    // the cues heard again and again are never quite the same twice
    const rate = Math.min(4, Math.max(0.25, Number(opts?.rate) || 1)) * (length < 0.7 ? 0.98 + Math.random() * 0.04 : 1);
    source.buffer = effects.buffer;
    source.playbackRate.value = rate;
    source.connect(out).connect(bus.sfx);
    source.start(now, start + effects.late, length);
    voices.push({ out, source, end: now + length / rate + 0.05 });
    if (DUCKS[name]) {
      bus.music.gain.cancelScheduledValues(now);
      bus.music.gain.setTargetAtTime(MUSIC_LEVEL * 0.3, now, 0.05);
      bus.music.gain.setTargetAtTime(MUSIC_LEVEL, now + DUCKS[name], 0.5);
    }
  }

  function setLoop(name, key, on) {
    const wanted = loopsWanted[name];
    // The game may repeat this every frame for every wok: only a change does work.
    if (!wanted || wanted.has(key) === !!on) return;
    if (on) wanted.add(key); else wanted.delete(key);
    syncLoops();
  }

  // `theme` is optional and remembered: music(true) alone plays the last one asked for
  // (the tune of the menus at first). A name that is not a tune changes nothing.
  function music(on, theme) {
    const tune = MUSIC_THEMES.includes(theme) ? theme : tuneWanted;
    if (musicWanted === !!on && tune === tuneWanted) return;
    musicWanted = !!on;
    tuneWanted = tune;
    syncMusic();
  }

  function setEnabled(flags) {
    const sfx = typeof flags?.sfx === 'boolean' ? flags.sfx : enabled.sfx;
    const musicFlag = typeof flags?.music === 'boolean' ? flags.music : enabled.music;
    if (sfx === enabled.sfx && musicFlag === enabled.music) return;
    enabled.sfx = sfx;
    enabled.music = musicFlag;
    sync();
  }

  loadEffects();       // on its way before the first tap
  return {
    unlock: quiet(unlock),
    play: quiet(play),
    setLoop: quiet(setLoop),
    music: quiet(music),
    setEnabled: quiet(setEnabled),
  };
}
