// Measures the sound files the way the game plays them (audio/audio.js), in a real browser.
//   node tools/soundcheck.cjs
// For every effect: starts at once, ends silent, how loud. For every loop and tune: no seam where it goes
// round. Then a busy kitchen through the game's own mixer: nothing too loud, the effects over the music.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

async function measure() {
  const engine = await import('/src/audio/audio.js'), { SHOTS, LOOP_CUTS } = await import('/src/audio/sprite.js');
  const { TUNES, decode, lateBy, soundUrl, createBus } = engine, RATE = 48000, problems = [], lines = [];
  const db = (x) => 20 * Math.log10(Math.max(1e-6, x)), fix = (x) => x.toFixed(1);
  const get = async (name) => decode(new OfflineAudioContext(2, 1, RATE), await (await fetch(soundUrl(name))).arrayBuffer());
  const rms = (d, a, b) => { let s = 0; for (let i = a; i < b; i++) s += d[i] * d[i]; return Math.sqrt(s / (b - a)); };
  const at = (s) => Math.round(s * RATE);
  const effects = await get('effects'), late = lateBy(effects), data = effects.getChannelData(0);
  lines.push(`effects: ${fix(effects.duration)} s, decoder late by ${(late * 1000).toFixed(1)} ms`);
  for (const [name, [start, length]] of Object.entries(SHOTS)) {
    const a = at(start + late), b = at(start + late + length); let peak = 0, on = -1;
    for (let i = a; i < b; i++) peak = Math.max(peak, Math.abs(data[i]));
    for (let i = a; i < b && on < 0; i++) if (Math.abs(data[i]) > peak * 0.12) on = (i - a) / RATE;
    const end = rms(data, b - at(0.008), b), before = rms(data, a - at(0.03), a - at(0.004));
    lines.push(`  ${name.padEnd(9)} ${length.toFixed(2)} s  peak ${fix(db(peak))} dB  heard after ${(on * 1000).toFixed(0)} ms  end ${fix(db(end))} dB`);
    if (on > 0.09) problems.push(`${name} comes late`);
    if (end > peak * 0.03) problems.push(`${name} is cut off`);
    if (before > peak * 0.03) problems.push(`${name}: something stands right before it`);
  }
  // where it goes round: what follows the end of the stretch must be what follows its beginning
  const seam = (d, from, length, name) => {
    let diff = 0, all = 0;
    const a = at(from), n = length * RATE;
    for (let i = 0; i < 2400; i++) {
      const k = a + n + i, lo = Math.floor(k), y = d[lo] + (d[lo + 1] - d[lo]) * (k - lo);
      diff += (y - d[a + i]) ** 2; all += d[a + i] ** 2;
    }
    const error = 10 * Math.log10(diff / all);
    lines.push(`  ${name.padEnd(11)} ${length.toFixed(2)} s  level ${fix(db(rms(d, a, a + Math.floor(n))))} dB  seam ${fix(error)} dB`);
    if (error > -6) problems.push(`${name} has a seam`);
  };
  for (const [name, [start, length]] of Object.entries(LOOP_CUTS)) seam(data, start + late, length, name);
  const tunes = {};
  for (const [name, length] of Object.entries(TUNES)) {
    const tune = tunes[name] = await get(name);
    if (tune.duration < length + 0.9) problems.push(`${name} is too short`);
    seam(tune.getChannelData(0), 0.3, length, name);
  }
  // a busy kitchen: the tune, three woks, and an effect every quarter of a second
  const mix = async (music, sounds) => {
    const ctx = new OfflineAudioContext(2, 12 * RATE, RATE), bus = createBus(ctx);
    const put = (buffer, to, when, from, length, gain = 1, loop = null) => {
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; g.gain.value = gain; s.connect(g).connect(to);
      if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = loop; s.start(when, from); } else s.start(when, from, length);
    };
    if (music) put(tunes.hawker, bus.music, 0, 38, 12);
    if (sounds) {
      const [a, n] = LOOP_CUTS.sizzle;
      for (const k of [0, 1, 2]) put(effects, bus.sfx, 1, a + late + k, 0, 0.55, [a + late, a + late + n]);
      const row = ['tap', 'add', 'toss', 'arrive', 'add', 'star', 'perfect', 'coin', 'happy', 'add', 'serve', 'coin', 'buy', 'plop', 'angry', 'win'];
      row.forEach((name, i) => put(effects, bus.sfx, 2 + i * 0.25, SHOTS[name][0] + late, SHOTS[name][1]));
    }
    const out = (await ctx.startRendering()).getChannelData(0); let peak = 0;
    for (const x of out) peak = Math.max(peak, Math.abs(x));
    return { peak, rms: rms(out, at(2), at(6.5)) };
  };
  const [music, sounds, both] = [await mix(true, false), await mix(false, true), await mix(true, true)];
  lines.push(`mix: music ${fix(db(music.rms))} dB, effects ${fix(db(sounds.rms))} dB, together ${fix(db(both.rms))} dB, highest peak ${both.peak.toFixed(2)}`);
  if (both.peak > 0.95) problems.push('the busy kitchen is too loud');
  if (sounds.rms < music.rms * 1.3) problems.push('the music covers the effects');
  return { lines, problems };
}

// the engine itself: wakes at a tap, changes its tune, falls silent when told to
async function live() {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms)), made = [], problems = [];
  const Real = window.AudioContext;
  window.AudioContext = class extends Real { constructor(...a) { super(...a); made.push(this); this.sources = 0; } createBufferSource() { const s = super.createBufferSource(); this.sources++; return s; } };
  const { createAudio } = await import('/src/audio/audio.js');
  const audio = createAudio(), ctx = () => made[0], count = () => ctx().sources;
  audio.music(true, 'home'); audio.play('tap');
  if (made.length) problems.push('sound before a tap');
  audio.unlock(); await wait(1500);
  if (ctx().state !== 'running') problems.push(`context is ${ctx().state}`);
  if (count() !== 1) problems.push(`the tune of the menus did not start (${count()})`);
  audio.play('tap'); audio.play('tap'); audio.play('nothing');
  if (count() !== 2) problems.push('one tap, one sound');
  audio.setLoop('sizzle', 'a', true); audio.setLoop('sizzle', 'a', true); audio.setLoop('sizzle', 'b', true);
  if (count() !== 4) problems.push('two woks, two sounds');
  audio.music(true, 'hawker'); audio.music(true, 'hawker'); await wait(1200);
  if (count() !== 5) problems.push('the venue has its tune, once');
  audio.setEnabled({ sfx: false, music: false }); audio.play('coin'); await wait(300);
  if (count() !== 5) problems.push('switched off and still at work');
  audio.setEnabled({ sfx: true, music: true }); await wait(1200);
  if (count() !== 8) problems.push(`switched on again: ${count() - 5} of 3 came back`);
  return problems;
}

(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${server.address().port}/dev/audio.html`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const pages = await Promise.all([measure, live].map(async (fn) => { const page = await browser.newPage(); await page.goto(url); return page.evaluate(fn); }));
  await browser.close(); server.close();
  console.log(pages[0].lines.join('\n'));
  const problems = [...pages[0].problems, ...pages[1]];
  console.log(problems.length ? `PROBLEMS:\n  ${problems.join('\n  ')}` : 'all sounds fine');
  process.exit(problems.length ? 1 : 0);
})().catch((err) => { console.error(err); process.exit(1); });
