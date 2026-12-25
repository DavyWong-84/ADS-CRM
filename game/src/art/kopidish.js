// Kopitiam food (stage 2, 茶室): what is cooking in the three kinds of station, and the
// seven finished dishes and drinks.
//   potFood(list)     what floats in the soup pot, raw -> cooked -> boiled to mush
//   grillFood(list)   bread on the charcoal grill, white -> golden -> charred
//   barFood(list)     the drink being put together on the drinks tray
//   dish(id, flags)   the finished plate, bowl, cup or glass
// Same conventions as food.js (the stage-1 counterpart): pieces return UNBAKED meshes or
// groups so that a factory bakes once; food is seen from above, so strands, sauces and
// liquids are open top surfaces.
//
// Reading distance: a pot is ~80 px wide on a phone and a drink ~40 px. Every model is a
// few bold shapes; a drink is told by its vessel first and its colour second.
import { THREE, C, rng, lerp, clamp, TAU, part, group, place, bake, dynamic, merge, sweep, blob, box, cyl, sph, rbox, lathe, torus, disc, wobble, paintFn, paintGrad, mix, darken, lighten } from './kit.js';
import { plate, bowl } from './cookware.js';
import { sprouts, dab } from './food.js';
import { D } from './dims.js';

// The shared colour sheet: the raw-ingredient artist paints the same things from these.
const K = {
  crumb: 0xfff1d0, crust: 0xc98a3c, toasted: 0xdfa24a, kaya: 0xa9852a, butter: 0xffdf6b,
  kopiO: 0x2b1a10, kopi: 0x8a5a36, teh: 0xb5521e, tehMilk: 0xd9935a, condensed: 0xfff4dc,
  noodle: 0xf0c64f, wontonSkin: 0xf6e6c0, wontonFill: 0xe9a79a, glaze: 0xb8322a, charSiu: 0xdc8f6e,
  curry: 0xd9601e, curryOil: 0xb42b12, taupok: 0xc98f38, stock: 0xe9d9a8,
};
// Colours only this module needs.
const P = {
  noodleFloury: 0xf6e4a6, noodleSoy: 0x5a2f12, wontonFloury: 0xfffaec, stockDeep: 0xd6bf80,
  eggShell: 0xd9995f, eggShellLight: 0xf3c69a, crack: 0x5a3a22, albumen: 0xfffdf4, albumenRunny: 0xf3e6bf, albumenEdge: 0xdcc99a, yolk: 0xff9a1a,
  mush: 0xcfc5ad, murk: 0xc4b99f, curryMurk: 0xb88a62, scum: 0xece6d6, curryCream: 0xf2a23a,
  crustDark: 0x94591f, grillLine: 0x7a4416, kayaDeep: 0x6e561a, butterMelt: 0xffd447,
  char: 0x17110f, charBrown: 0x4a2a16, ember: 0xff6a14,
  chamO: 0x3d1f11, cham: 0xa06a3c, milkSwirl: 0xe0bd94, froth: 0xfff0d6, frothShade: 0xe6bf92,
  glass: 0xcfe6ea, glassHi: 0xe6f4f5, rim: 0xffffff,
  choyStalk: 0xcfe69a, choyLeaf: 0x3f9d4b, pickledChilli: 0xb7cf4a, mint: 0x3fae4a, mintLight: 0x8fd86a,
  pepper: 0x8a745a,
};
// Broad liquid surfaces are 'soft': as 'gloss' they mirror the pale sky and wash out.
const LIQUID_KIND = 'soft';

const UP = new THREE.Vector3(0, 1, 0);

/* ----------------------------------------------------------------- shapes */

// Footprints that food can cover. radius(a): outline distance at angle a (x = cos a,
// z = sin a); norm(x, z): 0 at the centre, 1 on the outline.
const round = (r) => ({ radius: () => r, norm: (x, z) => Math.hypot(x, z) / r });
const oval = (rx, rz) => ({
  radius: (a) => 1 / Math.hypot(Math.cos(a) / rx, Math.sin(a) / rz),
  norm: (x, z) => Math.hypot(x / rx, z / rz),
});
// Rounded rectangle (superellipse).
const pad = (w, d) => ({
  radius: (a) => Math.pow(Math.pow(Math.abs(Math.cos(a)) / (w / 2), 4) + Math.pow(Math.abs(Math.sin(a)) / (d / 2), 4), -0.25),
  norm: (x, z) => Math.pow(Math.pow(Math.abs(x) / (w / 2), 4) + Math.pow(Math.abs(z) / (d / 2), 4), 0.25),
});
// Irregular blobby outline (puddles, smears, scum) that reaches out to radius r at most.
// sx / sz stretch it into an oval.
function splat(r, seed, wob = 0.14, sx = 1, sz = 1) {
  const R = rng(seed), p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, k = r / (1 + wob * 2.15);
  const base = oval(sx, sz);
  return {
    radius: (a) => k * base.radius(a) * (1 + wob * Math.sin(a * 2 + p1) + wob * 0.7 * Math.sin(a * 3 + p2) + wob * 0.45 * Math.sin(a * 5 + p3)),
    norm: (x, z) => Math.hypot(x / sx, z / sz) / r,
  };
}
// A slice of sandwich loaf lying flat: square body with the wider, domed head toward -z.
function loaf(w, d) {
  const body = pad(w * 0.9, d);
  const ear = (a, at) => Math.exp(-((Math.atan2(Math.sin(a - at), Math.cos(a - at)) / 0.4) ** 2));
  const radius = (a) => body.radius(a) * (1 + 0.1 * (ear(a, -0.72) + ear(a, -Math.PI + 0.72)) - 0.035 * (ear(a, 0.1) + ear(a, Math.PI - 0.1)));
  return { radius, norm: (x, z) => Math.hypot(x, z) / radius(Math.atan2(z, x)) };
}

// n evenly spread, repeatable spots inside an area (sunflower spiral with jitter).
function spots(n, area, R, { inner = 0, outer = 0.85, phase = 0 } = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = phase + i * 2.39996 + (R() - 0.5) * 0.6;
    const rho = area.radius(a) * lerp(inner, outer, Math.sqrt((i + 0.5) / n)) * lerp(0.92, 1.06, R());
    out.push({ x: Math.cos(a) * rho, z: Math.sin(a) * rho, ry: R() * TAU });
  }
  return out;
}

/* --------------------------------------------------------------- geometry */

// A patch draped over a height field, top side only: a liquid surface, a smear of kaya,
// a slice of bread. height(x, z, f) and color(x, y, z, f) get f = 0 at the centre .. 1 on
// the outline. fr: where the rings of vertices sit (two close together make a crisp
// colour edge). The outline drops by `skirt` so the patch has a visible thickness.
// (food.js has the same idea as sheet(); it is private there.)
function patch(area, height, color, { fr = [0.25, 0.5, 0.75, 1], seg = 18, skirt = 0.008, cx = 0, cz = 0 } = {}) {
  const pos = [cx, height(cx, cz, 0), cz], frac = [0], idx = [], rings = fr.length;
  for (let i = 0; i <= rings; i++) {
    const f = fr[Math.min(i, rings - 1)], drop = i === rings ? skirt : 0;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU, rho = area.radius(a) * f;
      const x = cx + Math.cos(a) * rho, z = cz + Math.sin(a) * rho;
      pos.push(x, height(x, z, f) - drop, z);
      frac.push(f);
    }
  }
  for (let j = 0; j < seg; j++) idx.push(0, 1 + ((j + 1) % seg), 1 + j);
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const a = 1 + i * seg + j, b = 1 + i * seg + ((j + 1) % seg), c = a + seg, d = b + seg;
    idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paintFn(g, typeof color === 'function' ? (x, y, z, i) => color(x, y, z, frac[i]) : () => color);
}

// Cross-sections for ribbon(): [across (-1..1), up (0..1), normal across, normal up].
const PROFILE = {
  round: [[-1, -0.3, -0.8, 0.6], [0, 1, 0, 1], [1, -0.3, 0.8, 0.6]],
  flat: [[-1, -0.35, -0.85, 0.5], [-0.6, 1, -0.2, 1], [0.6, 1, 0.2, 1], [1, -0.35, 0.85, 0.5]],
};
const _P = new THREE.Vector3(), _T = new THREE.Vector3(), _S = new THREE.Vector3(), _N = new THREE.Vector3(), _col = new THREE.Color();

// A strip following a smooth curve through `points`, top side only: one noodle, a leaf,
// a streak of sauce. w: width (number or fn(t)), h: height of the crown, shape: 'round'
// (noodle) | 'flat' (leaf, streak), color: hex or fn(t). The two edges are painted
// darker by `shade`, which is what separates one strand from the next at phone size.
// (Same construction as the private ribbon() in food.js, so both stages' noodles match.)
function ribbon(points, { w = 0.02, h = 0.006, shape = 'round', seg = 8, color = 0xffffff, taper = 0.6, shade = 0.3 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const prof = PROFILE[shape], m = prof.length;
  const widthAt = typeof w === 'function' ? w : () => w;
  const colorAt = typeof color === 'function' ? color : () => color;
  const pos = [], nor = [], col = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    curve.getPoint(t, _P); curve.getTangent(t, _T);
    _S.crossVectors(_T, UP);
    if (_S.lengthSq() < 1e-8) _S.set(0, 0, 1);
    _S.normalize();
    _N.crossVectors(_S, _T).normalize();
    const mid = clamp(Math.min(t, 1 - t) * 8); // 0 at the tips, 1 along the body
    const half = widthAt(t) * 0.5 * lerp(taper, 1, mid), dip = (1 - mid) * h * 0.8;
    _col.set(colorAt(t));
    for (const [u, v, nu, nv] of prof) {
      const a = u * half, b = v * h - dip, l = Math.hypot(nu, nv), k = Math.abs(u) === 1 ? 1 - shade : 1;
      pos.push(_P.x + _S.x * a + _N.x * b, _P.y + _S.y * a + _N.y * b, _P.z + _S.z * a + _N.z * b);
      nor.push((_S.x * nu + _N.x * nv) / l, (_S.y * nu + _N.y * nv) / l, (_S.z * nu + _N.z * nv) / l);
      col.push(_col.r * k, _col.g * k, _col.b * k);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, b = a + 1, c = a + m, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

// A flat ring lying on y = 0, facing up (a ripple, a foam collar).
const ring = (r0, r1, seg = 20) => lathe([[r1, 0], [r0, 0]], seg);

// A spiral streak lying on a flat surface at height y: oil on curry, milk in coffee.
function spiral(r0, r1, turns, y, opts, phase = 0) {
  const n = Math.max(6, Math.round(turns * 10)), pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = phase + t * turns * TAU, r = lerp(r0, r1, t); pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  return ribbon(pts, { shape: 'flat', seg: n * 2, shade: 0.1, taper: 0.3, ...opts });
}

/* ----------------------------------------------------------------- pieces */

// A heap of thin egg noodles: a dark lumpy bed with strands looping over it. The strands
// cover the bed only loosely, so the gaps between them read as shadow: that is what
// says "noodles" at phone size. Returns { g, top } where top(x, z) is the height of the
// heap, for whatever is put on it.
function noodleHeap({ r, h, y0 = 0, n = 12, w = 0.024, len = 0.24, curl = 0.9, seg = 12, tones, bedColor = tones[0], kind = 'gloss', seed = 1, cx = 0, cz = 0 }) {
  const R = rng(seed), area = round(r), p1 = R() * TAU, p2 = R() * TAU;
  const top = (x, z) => y0 + h * Math.pow(Math.max(0, 1 - area.norm(x - cx, z - cz) ** 2), 0.7);
  const lump = (x, z) => Math.sin(x * 95 + p1) * Math.cos(z * 85 + p2);
  const lo = darken(bedColor, 0.7), hi = darken(bedColor, 0.48);
  const bed = patch(round(r * 0.8), (x, z) => top(x, z) - 0.003 + 0.004 * lump(x, z), (x, y, z, f) => mix(hi, lo, clamp(f * f + 0.25 * lump(x, z))), { seg: 22, skirt: 0.012, cx, cz });
  const pts = 7, step = len / (pts - 1), reach = r - w * 0.5, geos = [];
  spots(n, round(reach), R, { outer: 0.9 }).forEach((s, i) => {
    let x = s.x, z = s.z, th = s.ry;
    const bend = (R() < 0.5 ? -1 : 1) * curl * lerp(0.5, 1.3, R()), line = [];
    for (let k = 0; k < pts; k++) {
      line.push([cx + x, top(cx + x, cz + z) + w * 0.18 + 0.014 * (i / Math.max(1, n - 1)), cz + z]);
      th += bend + (R() - 0.5) * 0.7;
      if (Math.hypot(x + Math.cos(th) * step, z + Math.sin(th) * step) > reach) th = Math.atan2(-z, -x) + (R() - 0.5) * 1.2; // stay on the heap
      x += Math.cos(th) * step; z += Math.sin(th) * step;
    }
    geos.push(ribbon(line, { w, h: w * 0.5, seg, color: tones[Math.floor(R() * tones.length)], shade: 0.46 }));
  });
  return { g: group([part(bed, null, kind), part(merge(geos), null, kind)], null, 'noodles'), top };
}

// One slice of char siu lying on y = 0, long side along x: pink meat, red glazed rim.
function charSiuSlice(meat, rim, kind, len = 0.086, wid = 0.05) {
  const geo = patch(pad(len, wid), (x, z, f) => 0.012 - 0.004 * f * f, (x, y, z, f) => (f > 0.72 ? rim : meat), { fr: [0.4, 0.68, 0.76, 1], seg: 14, skirt: 0.012 });
  return part(geo, null, kind);
}

// n slices fanned like roof tiles, each leaning on the one behind it and facing the
// cook. The fan runs along +z from the origin, which is under the middle slice.
function charSiuFan(n, meat, rim, kind, s = 1) {
  const g = group([], null, 'charsiu'), lean = 0.5, pitch = 0.03;
  for (let i = 0; i < n; i++) {
    const u = i - (n - 1) / 2;
    g.add(place(charSiuSlice(meat, rim, kind), { p: [u * 0.007, 0.025 * Math.sin(lean) + 0.002, u * pitch], r: [lean, u * 0.16, 0] }));
  }
  return place(g, { s });
}

// A wonton lying on y = 0: a plump parcel of filling (it shows through the skin by
// `show`) trailing a pleated tail of loose skin toward -x, like a goldfish.
function wonton(skin, fill, show, kind, seed = 1) {
  const r = 0.029, body = blob(r, { squash: 0.8, amp: 0.1, seed, ws: 10, hs: 6 });
  paintFn(body, (x, y, z) => mix(skin, fill, show * clamp(0.3 + y / (r * 0.8))));
  // the tail fans out behind the parcel; its rim curls up and the pleats are painted in
  const fan = { radius: (a) => 0.022 + 0.046 * Math.pow(Math.max(0, -Math.cos(a)), 0.7) * (1 + 0.12 * Math.sin(a * 9 + seed)) };
  const pleat = (x, z) => 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 9 + seed);
  const tail = patch(fan, (x, z, f) => 0.006 + 0.016 * f * f * pleat(x, z), (x, y, z, f) => mix(skin, darken(skin, 0.34), f * (1 - pleat(x, z))), { fr: [0.4, 0.75, 1], seg: 18, skirt: 0.008 });
  return group([part(body, null, kind, { p: [0.006, r * 0.48, 0], s: [1.12, 1, 1] }), part(tail, null, kind)], null, 'wonton');
}

// A fried tofu puff resting on y = 0: a spongy rounded cube, darker on its corners.
function tofuPuff(color, kind, seed = 1, s = 0.056) {
  const geo = wobble(rbox(s, s * 0.78, s, s * 0.3, 1), s * 0.05, 70, seed), far = s * 0.62;
  paintFn(geo, (x, y, z) => mix(lighten(color, 0.1), darken(color, 0.34), clamp((Math.hypot(x, y, z) / far - 0.7) * 3)));
  return part(geo, null, kind, { p: [0, s * 0.39, 0] });
}

// A whole egg in its shell lying along x, centred on the origin.
function shellEgg(len, dark, light) {
  const prof = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI; prof.push([len * 0.39 * Math.sin(t) * (1 + 0.2 * Math.cos(t)), -(len / 2) * Math.cos(t)]); }
  const geo = lathe(prof, 14);
  geo.rotateZ(Math.PI / 2);
  return paintGrad(geo, dark, light, 'y', 1.3);
}

// A steel spoon lying on y = 0: bowl at the origin, handle along +x.
function spoon(len = 0.11, bowlR = 0.017) {
  const steel = lighten(C.steel, 0.25);
  const cup = sph(bowlR, 10, 6);
  cup.scale(1.3, 0.38, 0.92);
  const handle = sweep([[bowlR * 0.9, 0.003, 0], [len * 0.55, 0.006, 0], [len, 0.003, 0]], { rx: (t) => lerp(0.0035, 0.006, t), ry: 0.0025, radial: 5, tubular: 6 });
  return group([part(cup, steel, 'metal', { p: [0, bowlR * 0.3, 0] }), part(handle, steel, 'metal')], null, 'spoon');
}

// Small glossy bubbles sitting on a surface at height y, inside `area`.
function bubbles(n, area, color, R, { y = 0, inner = 0.6, outer = 0.94, size = [0.007, 0.013] } = {}) {
  const geos = [];
  for (const s of spots(n, area, R, { inner, outer, phase: R() * TAU })) {
    const r = lerp(size[0], size[1], R()), b = sph(r, 7, 4);
    b.scale(1, 0.6, 1); b.translate(s.x, y, s.z);
    geos.push(paintGrad(b, color, lighten(color, 0.55), 'y'));
  }
  return part(merge(geos), null, 'gloss');
}

// Refuse ids this station cannot hold: a typo in the game's tables should fail loudly.
function checked(ingredients, known, station) {
  const list = [...new Set(ingredients)];
  for (const id of list) if (!known.includes(id)) throw new Error(`unknown ${station} ingredient: ${id}`);
  return list;
}

/* --------------------------------------------------------------- soup pot */

const POT_R = D.potFoodR;
// Nothing may reach below the liquid by more than this (the pot's own broth is there).
const POT_FLOOR = -0.002;

// One builder per ingredient. c = { g (floating things), still (on the liquid itself),
// k (cooked 0..1), burnt, has(id), heap (top of the noodle heap), liquid (its colour),
// seed, mush(color, take) (fades a colour when boiled to mush), kind(k) }.
const IN_POT = {
  // two eggs in their shells; boiled too long they crack and leak white
  egg(c) {
    const dark = c.mush(mix(P.eggShell, lighten(P.eggShell, 0.12), c.k), 0.25), light = c.mush(P.eggShellLight, 0.25);
    [[-0.07, 0.014, 0.4], [0.072, -0.02, 2.75]].forEach(([x, z, ry], i) => {
      const egg = group([part(shellEgg(0.128, dark, light), null, 'soft')], { p: [x, 0.012, z], r: [0, ry, 0] });
      if (c.burnt) {
        const crack = ribbon([[-0.03, 0.05, 0.004], [-0.012, 0.051, -0.008], [0.004, 0.052, 0.006], [0.022, 0.049, -0.004]], { w: 0.006, h: 0.002, shape: 'flat', seg: 6, color: P.crack, shade: 0 });
        egg.add(part(crack, null, 'matte'));
        // egg white that has leaked and set in the water
        egg.add(part(blob(0.03, { squash: 0.5, amp: 0.3, seed: c.seed + i, ws: 9, hs: 5 }), P.albumen, 'soft', { p: [0.012, 0.012, 0.05] }));
        egg.add(part(blob(0.02, { squash: 0.5, amp: 0.3, seed: c.seed + i + 5, ws: 8, hs: 5 }), P.albumen, 'soft', { p: [-0.03, 0.008, 0.052] }));
      }
      c.g.add(egg);
      // a ripple where the shell meets the water
      const ripple = ring(0.062, 0.071, 20);
      ripple.scale(1.12, 1, 0.86);
      c.still.add(part(ripple, lighten(c.liquid, 0.45), 'gloss', { p: [x, 0.0012, z], r: [0, ry, 0] }));
    });
  },
  // raw: a tight floury puck. It loosens, spreads and turns glossy gold as it cooks.
  noodle(c) {
    const gold = c.has('curry') ? mix(K.noodle, K.curry, 0.12) : K.noodle;
    const base = c.mush(mix(P.noodleFloury, gold, Math.pow(c.k, 0.8)), 0.72);
    const heap = noodleHeap({
      r: c.heapR, h: c.heapH, tones: [lighten(base, 0.3), base, darken(base, 0.16)], bedColor: mix(base, c.liquid, 0.3), seed: c.seed, kind: c.kind(c.k > 0.25 ? 'gloss' : 'matte'),
      ...(c.burnt ? { n: 20, w: 0.034, len: 0.075, curl: 1.6, seg: 5 } : { n: 11, w: lerp(0.023, 0.026, c.k), len: lerp(0.22, 0.3, c.k), curl: lerp(1.3, 0.85, c.k) }),
    });
    c.g.add(heap.g);
  },
  // three wontons: floury white going translucent pink; boiled to mush they burst open
  wonton(c) {
    const skin = c.mush(mix(P.wontonFloury, K.wontonSkin, c.k), 0.4), fill = c.mush(K.wontonFill, 0.25);
    [2.2, 3.5, 4.75].forEach((a, i) => {
      const x = Math.cos(a) * 0.106, z = Math.sin(a) * 0.106, y = c.heap(x, z), ry = Math.PI - a + (i - 1) * 0.5; // tails trail outward
      if (c.burnt) {
        // a rag of skin with the filling fallen out beside it
        const rag = patch(splat(0.05, c.seed + i, 0.24), () => 0.004, () => skin, { fr: [0.5, 1], seg: 14, skirt: 0.004 });
        c.g.add(part(rag, null, 'soft', { p: [x, y, z], r: [0, ry, 0] }));
        c.g.add(part(blob(0.018, { squash: 0.7, amp: 0.25, seed: c.seed + i, ws: 8, hs: 5 }), fill, 'soft', { p: [x * 0.82, y + 0.008, z * 0.82] }));
      } else {
        c.g.add(place(wonton(skin, fill, 0.1 + 0.45 * c.k, c.kind(c.k > 0.25 ? 'gloss' : 'soft'), c.seed + i), { p: [x, y - 0.004, z], r: [0, ry, 0] }));
      }
    });
  },
  // a fan of sliced char siu on the cook's side
  charsiu(c) {
    const meat = c.mush(mix(K.charSiu, darken(K.charSiu, 0.06), c.k), 0.45), rim = c.mush(K.glaze, 0.55);
    const x = 0.062, z = 0.078;
    c.g.add(place(charSiuFan(3, meat, rim, c.kind('gloss'), c.burnt ? 0.86 : 1), { p: [x, Math.max(0, c.heap(x, z) - 0.006), z], r: [0, 0.5, 0] }));
  },
  // the curry itself is the liquid (see potFood); here: the chilli oil floating on it
  curry(c) {
    const oil = c.mush(K.curryOil, 0.45), R = rng(c.seed);
    const y = 0.0012, w = lerp(0.011, 0.016, c.k);
    c.still.add(part(merge([
      spiral(0.13, 0.166, 0.6, y, { w, h: 0.0012, color: oil }, 0.4),
      spiral(0.168, 0.14, 0.5, y, { w: w * 0.8, h: 0.0012, color: oil }, 3.3),
    ]), null, 'gloss'));
    const drops = [];
    for (const s of spots(7, round(POT_R), R, { inner: 0.72, outer: 0.87, phase: 1.9 })) {
      const d = disc(lerp(0.006, 0.012, R()), 8), col = R() < 0.5 ? oil : lighten(c.liquid, 0.3);
      d.translate(s.x, y + 0.0006, s.z);
      drops.push(paintFn(d, () => col));
    }
    c.still.add(part(merge(drops), null, 'gloss'));
  },
  // tofu puffs soaking up the broth
  taupok(c) {
    const col = c.mush(c.has('curry') ? mix(K.taupok, K.curry, 0.12 * c.k) : K.taupok, 0.4);
    [[2.75, 0.3], [3.95, 1.2], [5.15, 0.7], [6.1, 2.0]].forEach(([a, ry], i) => {
      const x = Math.cos(a) * 0.13, z = Math.sin(a) * 0.13;
      const puff = group([tofuPuff(col, c.kind('soft'), c.seed + i)], { p: [x, c.heap(x, z) - 0.014, z], r: [(i % 2 ? 1 : -1) * 0.16, ry, 0.12], s: c.burnt ? [1.2, 0.8, 1.2] : 1 });
      c.g.add(puff);
    });
  },
};
const POT_IDS = Object.keys(IN_POT);
const POT_SEED = { egg: 13, noodle: 29, wonton: 43, charsiu: 59, curry: 73, taupok: 89 };

// What floats in the soup pot for a list of ingredient ids (in the order they went in).
// Origin: centre of the liquid surface (y = 0 is the liquid level). It brings its own
// opaque disc of liquid: clear stock, or curry once 'curry' is in. Everything else stays
// inside radius D.potFoodR. liquidR: radius of that disc; pass the pot's inner radius
// to hide the pot's own stock completely (a curry otherwise keeps a pale ring).
// cooked 0..1: raw -> done. burnt: boiled to mush (cloudy, swollen, broken, scummy).
// The floating things are the dynamic node 'floaters'; userData.update(t) bobs them.
export function potFood(ingredients, { cooked = 0, burnt = false, seed = 1, liquidR = POT_R } = {}) {
  const list = checked(ingredients, POT_IDS, 'pot');
  const has = (id) => list.includes(id), k = clamp(cooked), curry = has('curry');
  const mush = (color, take = 0.6) => (burnt ? mix(color, P.mush, take) : color);
  const heapR = burnt ? 0.145 : lerp(0.1, 0.136, k), heapH = burnt ? 0.014 : lerp(0.036, 0.028, k);
  const heap = has('noodle') ? (x, z) => heapH * Math.pow(Math.max(0, 1 - (x * x + z * z) / (heapR * heapR)), 0.7) : () => 0;
  const R = rng(seed * 17 + 5);

  // The liquid: `deep` in the middle of the pot, `edge` at the wall. Stock is darkest
  // where it is deep; coconut milk keeps the middle of a curry orange while the chilli
  // oil gathers at the wall; overcooked soup is one cloudy colour.
  let liquid, deep, edge;
  if (burnt) { liquid = curry ? P.curryMurk : P.murk; deep = darken(liquid, 0.06); edge = liquid; }
  else if (curry) { liquid = mix(lighten(K.curry, 0.1), K.curry, k); deep = mix(liquid, P.curryCream, 0.45); edge = mix(liquid, K.curryOil, 0.3); }
  else { liquid = mix(lighten(K.stock, 0.12), K.stock, k); deep = mix(liquid, P.stockDeep, 0.6); edge = lighten(liquid, 0.2); }
  const still = group([], null, 'liquid'), floaters = dynamic(group([]), 'floaters');
  const surface = patch(round(liquidR), () => 0, (x, y, z, f) => mix(deep, edge, Math.pow(f, curry ? 5 : 3)), { fr: [0.35, 0.65, 0.88, 1], seg: 32, skirt: 0.002 });
  still.add(part(surface, null, LIQUID_KIND));
  list.forEach((id) => IN_POT[id]({ g: floaters, still, k, burnt, has, heap, heapR, heapH, liquid, seed: seed * 131 + POT_SEED[id], mush, kind: (kd) => (burnt ? 'soft' : kd) }));
  // a simmer: more bubbles the longer it cooks
  still.add(bubbles(burnt ? 11 : Math.round(2 + 9 * k), round(POT_R), lighten(liquid, 0.25), R, { y: 0.001, outer: 0.86 }));
  if (burnt) {
    // scum: pale rafts of foam on a cloudy soup
    for (const s of spots(4, round(POT_R), R, { inner: 0.5, outer: 0.68, phase: 0.8 })) {
      const raft = patch(splat(lerp(0.03, 0.05, R()), seed + s.ry * 9, 0.22), () => 0.003, (x, y, z, f) => mix(P.scum, liquid, f * f * 0.6), { fr: [0.6, 1], seg: 12, skirt: 0.003 });
      still.add(part(raft, null, 'matte', { p: [s.x, 0, s.z] }));
    }
  }

  const g = bake(group([still, floaters], null, 'potFood'));
  g.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < POT_FLOOR) pos.setY(i, POT_FLOOR);
  });
  const phase = seed * 1.7;
  g.userData.update = (t) => {
    floaters.position.y = 0.0015 * (1 + Math.sin(t * 2.3 + phase));
    floaters.rotation.set(0.009 * Math.sin(t * 1.7 + phase), 0, 0.009 * Math.sin(t * 1.3 + phase * 2));
  };
  g.userData.ingredients = list;
  return g;
}

/* ------------------------------------------------------------ toast grill */

const SLICE = { w: 0.205, d: 0.27, thick: 0.04, x: 0.109 };
const GRILL_IDS = ['bread', 'kaya', 'butter'];

// How the charcoal changes a colour: toasting takes it from `raw` to `done`; burnt = char.
function toasting(cooked, burnt) {
  const tone = (raw, done = raw, charTake = 1) => (burnt ? mix(done, P.char, 0.92 * charTake) : mix(raw, done, cooked));
  tone.kind = (k) => (burnt ? 'matte' : k);
  return tone;
}

// One thick slice lying on y = 0 with what has been put on it. spread: 'kaya' / 'butter'
// in the order they went on. Returns a group.
function grillSlice(spread, tone, k, burnt, seed) {
  const area = loaf(SLICE.w, SLICE.d), T = SLICE.thick, R = rng(seed), g = group([], null, 'slice');
  const face = tone(K.crumb, K.toasted), crust = tone(K.crust, P.crustDark), p1 = R() * TAU, p2 = R() * TAU;
  const mottle = (x, z) => 0.5 + 0.5 * Math.sin(x * 70 + p1) * Math.cos(z * 60 + p2);
  const colour = (x, y, z, f) => {
    if (f > 0.9) return crust;
    if (burnt) return mix(face, P.charBrown, 0.18 * mottle(x, z));
    return mix(face, tone(K.crumb, K.crust), Math.pow(f / 0.86, 3) * 0.55 + 0.12 * mottle(x, z) * k); // the edges toast first
  };
  g.add(part(patch(area, (x, z, f) => T - 0.009 * Math.pow(f, 5), colour, { fr: [0.3, 0.6, 0.86, 0.93, 1], seg: 28, skirt: T - 0.009 }), null, 'soft'));
  // grill lines: scorched where the bread lay on the wires
  if (k > 0.2 || burnt) {
    const line = tone(mix(K.crumb, K.toasted, 0.5), P.grillLine), ang = 0.62, dx = Math.cos(ang), dz = Math.sin(ang), lines = [];
    for (let i = 0; i < 4; i++) {
      const o = (i - 1.5) * 0.052, inside = [];
      for (let s = -0.16; s <= 0.16; s += 0.004) if (area.norm(dx * s - dz * o, dz * s + dx * o) < 0.8) inside.push(s);
      const s0 = inside[0], s1 = inside[inside.length - 1];
      lines.push(ribbon([s0, (s0 + s1) / 2, s1].map((s) => [dx * s - dz * o, T + 0.0005, dz * s + dx * o]), { w: 0.013, h: 0.0015, shape: 'flat', seg: 2, color: line, shade: 0.1, taper: 0.5 }));
    }
    g.add(part(merge(lines), null, 'soft'));
  }
  let y = T;
  for (const what of spread) {
    if (what === 'kaya') {
      // a generous knife-smear, ridged where the knife went
      const col = tone(K.kaya, darken(K.kaya, 0.1)), deep = tone(P.kayaDeep, P.kayaDeep);
      const ridge = (x, z) => 0.5 + 0.5 * Math.sin((x * 0.6 + z) * 75 + p1);
      const smear = patch(splat(0.1, seed + 2, 0.1, 0.78, 1), (x, z, f) => y + 0.007 * (1 - Math.pow(f, 4)) + 0.003 * ridge(x, z), (x, yy, z) => mix(deep, col, ridge(x, z)), { fr: [0.4, 0.75, 1], seg: 20, skirt: 0.006, cz: 0.006 });
      g.add(part(smear, null, tone.kind('gloss')));
      y += 0.008;
    } else {
      // a thick cold pat that slumps into a golden pool as the bread heats up; it is
      // tall enough to stand clear of the kaya whichever went on first
      const melt = burnt ? 1 : k, col = tone(K.butter, mix(K.butter, P.butterMelt, 0.5), 0.75);
      if (melt > 0.12) {
        const pool = patch(splat(lerp(0.03, 0.074, melt), seed + 4, 0.16), (x, z, f) => y + 0.003 * (1 - f * f) + 0.001, () => tone(P.butterMelt, P.butterMelt, 0.8), { fr: [0.55, 1], seg: 16, skirt: 0.003, cx: 0.004, cz: 0.012 });
        g.add(part(pool, null, tone.kind('gloss')));
      }
      const h = lerp(0.03, 0.012, melt), w = lerp(0.084, 0.068, melt);
      g.add(part(rbox(w, h, w * 0.86, lerp(0.007, 0.006, melt), 1), col, tone.kind('gloss'), { p: [0.004, y + h / 2 + 0.001, 0.012], r: [0, 0.3, 0] }));
    }
  }
  if (burnt) {
    for (const s of spots(3, area, R, { inner: 0.55, outer: 0.9, phase: R() * TAU })) {
      g.add(part(blob(lerp(0.008, 0.013, R()), { squash: 0.7, seed: seed + 1, ws: 5, hs: 3 }), R() < 0.4 ? C.flameTip : P.ember, 'glow', { p: [s.x, T, s.z] }));
    }
  }
  return g;
}

// What lies on the toast grill's wire rack. Origin: centre of the rack's top surface;
// stays inside D.grillFoodW x D.grillFoodD. 'bread' = two thick slices side by side;
// 'kaya' and 'butter' (either order) go on each. cooked 0..1: white -> golden with grill
// lines, butter melting. burnt: charred, with embers.
export function grillFood(ingredients, { cooked = 0, burnt = false, seed = 1 } = {}) {
  const list = checked(ingredients, GRILL_IDS, 'grill');
  const k = clamp(cooked), tone = toasting(k, burnt), g = group([], null, 'grillFood');
  if (list.includes('bread')) {
    const spread = list.filter((id) => id !== 'bread');
    for (const side of [-1, 1]) g.add(place(grillSlice(spread, tone, k, burnt, seed * 31 + side + 2), { p: [side * SLICE.x, 0, 0], r: [0, side * 0.05, 0] }));
  }
  g.userData.ingredients = list;
  return bake(g);
}

/* ----------------------------------------------------------------- drinks */

const BAR_IDS = ['kopi', 'teh', 'milk'];

// The colour of what is in the vessel.
function brew(list) {
  const kopi = list.includes('kopi'), teh = list.includes('teh'), milk = list.includes('milk');
  if (kopi && teh) return milk ? P.cham : P.chamO;
  if (kopi) return milk ? K.kopi : K.kopiO;
  if (teh) return milk ? K.tehMilk : K.teh;
  return K.condensed;
}

// The surface of a drink: a disc at height y, a shade darker in the middle, with an
// optional spiral of milk that has just been stirred in.
function drinkSurface(g, r, y, color, swirl, seed) {
  g.add(part(paintFn(disc(r, 18), (x, yy, z) => mix(darken(color, 0.12), color, Math.pow(Math.hypot(x, z) / r, 2))), null, LIQUID_KIND, { p: [0, y, 0] }));
  if (swirl) g.add(part(spiral(r * 0.12, r * 0.74, 1.3, y + 0.0008, { w: r * 0.24, h: 0.0012, color: P.milkSwirl }, seed), null, LIQUID_KIND));
}

// The kopitiam cup: thick white porcelain with a green band, on its saucer.
// fill 0..1: how full it is.
function cupAndSaucer(color, fill, swirl, seed) {
  const W = C.ceramic, B = C.enamelGreen, g = group([], null, 'cup'), y0 = 0.009, h = 0.08;
  g.add(part(lathe([
    [0, 0, W], [0.05, 0, W], [0.056, 0.005, W], [0.094, 0.017, W], [0.101, 0.021, W], [0.1, 0.025, W], [0.095, 0.0235, W],
    [0.095, 0.0235, B], [0.081, 0.018, B], [0.081, 0.018, W], [0.05, 0.01, W], [0, 0.009, W],
  ], 24), null, 'gloss'));
  const level = lerp(0.03, h - 0.01, fill), rIn = lerp(0.045, 0.055, level / h);
  g.add(part(lathe([
    [0, 0, W], [0.034, 0, W], [0.04, 0.004, W], [0.05, 0.022, W], [0.0575, 0.046, W],
    [0.0575, 0.046, B], [0.0605, 0.064, B], [0.0605, 0.064, W], [0.0625, 0.077, W],
    [0.061, 0.081, W], [0.057, 0.079, W], [rIn, level - 0.002, W],
  ], 22), null, 'gloss', { p: [0, y0, 0] }));
  drinkSurface(g, rIn, y0 + level, color, swirl, seed);
  // the ear, turned toward the cook's right hand
  const ear = part(torus(0.023, 0.0078, 6, 10, Math.PI), W, 'gloss', { p: [0.056, y0 + 0.043, 0], r: [0, 0, -Math.PI / 2] });
  g.add(group([ear], { r: [0, -0.5, 0] }));
  return g;
}

// A glass vessel. The kit has no transparent material, so the wall is painted with what
// would show through it: a thick pale base, the drink up to its level with a band of
// foam on top if it is frothy, pale glass above. A white streak down the side sells the
// shine. fill 0..1; froth: height of the head of foam above the rim (0 = none).
function glassOf({ rBot, rTop, h, color, fill, froth = 0, swirl = false, seed = 1 }) {
  const g = group([], null, 'glass'), base = 0.016, wall = 0.006;
  const level = froth ? h - 0.004 : lerp(base + 0.02, h - 0.012, fill), rAt = (y) => lerp(rBot, rTop, y / h);
  const deep = darken(color, 0.12), lit = mix(color, lighten(color, 0.35), 0.5);
  const band = froth ? Math.min(0.026, (level - base) * 0.3) : 0;
  const profile = [
    [0, 0, P.glass], [rBot - 0.005, 0, P.glass], [rBot, 0.005, P.glass], [rAt(base), base, P.glassHi],
    [rAt(base), base, lit], [rAt(lerp(base, level, 0.45)), lerp(base, level, 0.45), color], [rAt(level - band), level - band, deep],
  ];
  if (band) profile.push([rAt(level - band), level - band, P.froth], [rAt(level), level, P.froth]);
  else profile.push([rAt(level), level, deep]);
  profile.push(
    [rAt(level), level, P.glassHi], [rTop, h, P.glassHi], [rTop - 0.002, h + 0.003, P.rim], [rTop - wall, h, P.glass],
    [rAt(level) - wall, Math.min(level, h - 0.002) - 0.001, P.glass],
  );
  g.add(part(lathe(profile, 26), null, 'gloss'));
  if (froth) {
    // 拉茶: a tall, lumpy head of foam standing above the rim
    const R = rng(seed), p1 = R() * TAU, r = rTop - 0.003;
    const head = patch(round(r), (x, z, f) => h - 0.002 + froth * Math.pow(1 - f * f, 0.6) + 0.004 * Math.sin(x * 120 + p1) * Math.cos(z * 110), (x, y, z, f) => mix(P.froth, P.frothShade, 0.5 * f * f + 0.25 * (0.5 + 0.5 * Math.sin(x * 120 + p1) * Math.cos(z * 110))), { fr: [0.4, 0.75, 1], seg: 18, skirt: 0.004 });
    g.add(part(head, null, 'soft'));
    g.add(bubbles(5, round(r), P.froth, R, { y: h + froth * 0.55, inner: 0.2, outer: 0.7, size: [0.006, 0.011] }));
  } else {
    drinkSurface(g, rAt(level) - wall, level, color, swirl, seed);
  }
  // the streak of light: on the cook's side, left of centre, leaning with the wall
  const a = 2.05, len = h * 0.6, yMid = h * 0.52, slope = Math.atan2(rTop - rBot, h);
  const streak = part(rbox(rTop * 0.18, len, 0.003, 0.0014, 1), mix(color, 0xffffff, 0.8), 'gloss', { p: [0, yMid, rAt(yMid) + 0.0004], r: [slope, 0, 0] });
  g.add(group([streak], { r: [0, Math.PI / 2 - a, 0] }));
  return g;
}

const MUG = { rBot: 0.054, rTop: 0.056, h: 0.124 };
const TALL_GLASS = { rBot: 0.037, rTop: 0.05, h: 0.176 };

// The glass mug that teh comes in: straight sides, a big ear.
function glassMug(color, fill, froth, seed) {
  const g = glassOf({ ...MUG, color, fill, froth, seed });
  const ear = part(torus(0.033, 0.0085, 6, 14, Math.PI), P.glassHi, 'gloss', { p: [MUG.rTop - 0.003, MUG.h * 0.5, 0], r: [0, 0, -Math.PI / 2] });
  g.add(group([ear], { r: [0, -0.5, 0] }));
  return g;
}

// The vessel and drink for a list of bar ingredients, as an unbaked group. The vessel
// tells the three drinks apart: kopi and teh together -> tall glass; teh -> glass mug;
// otherwise the white cup. full: a finished drink is filled to the top whatever went in.
function drink(list, { full = false, seed = 1 } = {}) {
  const kopi = list.includes('kopi'), teh = list.includes('teh'), milk = list.includes('milk');
  const color = brew(list), swirl = milk && (kopi || teh);
  const fillOf = (steps) => (full ? 1 : clamp(lerp(0.4, 1, list.length / steps)));
  if (kopi && teh) return glassOf({ ...TALL_GLASS, color, fill: fillOf(3), swirl, seed });
  if (teh) return glassMug(color, fillOf(2), milk ? 0.03 : 0, seed);
  return cupAndSaucer(color, fillOf(2), swirl, seed);
}

// The drink being made, standing on the drinks tray. Origin: centre of its underside;
// stays inside radius D.drinkR and under D.drinkH. The vessel tells the three drinks
// apart: white cup and saucer (kopi), glass mug (teh), tall glass (kopi + teh).
export function barFood(ingredients, { seed = 1 } = {}) {
  const list = checked(ingredients, BAR_IDS, 'bar');
  const g = list.length ? drink(list, { seed }) : group([]);
  g.name = 'barFood';
  g.userData.ingredients = list;
  return bake(g);
}

/* ----------------------------------------------------------------- dishes */

// Top surface of cookware.plate({ r }) as a height field, so food follows the rim.
const plateTop = (r) => {
  const k = r / 0.2;
  return (x, z) => {
    const rho = Math.hypot(x, z) / k;
    return k * (rho < 0.112 ? 0.016 : rho < 0.13 ? lerp(0.016, 0.022, (rho - 0.112) / 0.018) : lerp(0.022, 0.0393, (rho - 0.13) / 0.063));
  };
};

// One half of the cut sandwich: L long (x), W wide (z), each slice of toast T thick.
const HALF = { L: 0.165, W: 0.082, T: 0.022 };

// Half a kaya toast sandwich: toast, kaya, (butter slabs,) toast. Lies on y = 0, long
// side along x, cut face toward +z. Layers are thicker than life so the filling still
// reads when the whole plate is 70 px wide.
function toastHalf(butter, seed) {
  const { L, W, T } = HALF, g = group([], null, 'toastHalf'), R = rng(seed);
  const inside = mix(K.crumb, K.toasted, 0.12);
  const bread = (y, top) => {
    const geo = rbox(L, T, W, 0.007, 1);
    paintFn(geo, (x, yy, z) => (z > W / 2 - 0.002 ? inside : (top ? yy > T / 2 - 0.002 : yy < -T / 2 + 0.002) ? K.toasted : mix(K.crust, P.crustDark, 0.3)));
    return part(geo, null, 'soft', { p: [0, y + T / 2, 0] });
  };
  let y = 0;
  g.add(bread(y, false)); y += T - 0.001;
  // kaya oozing out of the cut side
  g.add(part(wobble(rbox(L - 0.006, 0.016, W, 0.006, 1), 0.0025, 60, seed), mix(K.kaya, P.kayaDeep, 0.45), 'gloss', { p: [0, y + 0.007, 0.005] })); y += 0.013;
  if (butter) {
    // cold slabs, too thick to melt, poking out of the sandwich
    for (const x of [-0.052, 0.003, 0.057]) g.add(part(rbox(0.048, 0.024, W + 0.006, 0.005, 1), mix(K.butter, 0xffffff, 0.1 + R() * 0.12), 'gloss', { p: [x + (R() - 0.5) * 0.006, y + 0.011, 0.012], r: [0, (R() - 0.5) * 0.12, 0] }));
    y += 0.021;
  }
  g.add(bread(y, true)); y += T;
  const marks = [];
  for (let i = 0; i < 4; i++) {
    const m = box(0.009, 0.0016, 0.07);
    m.rotateY(0.62); m.translate((i - 1.5) * 0.04, y + 0.0002, 0);
    marks.push(m);
  }
  g.add(part(merge(marks.map((m) => paintFn(m, () => P.grillLine))), null, 'soft'));
  return g;
}

// 咖椰吐司 kaya toast. flags: { butter }
function toast(flags, seed) {
  const pl = plate({ r: 0.155, rim: C.enamelGreen }), y0 = pl.userData.foodY;
  const g = group([pl], null, 'dish-toast');
  // One half lies flat on the cook's side. The other is tipped back against it, front
  // edge up on the flat half's back, so its cut side faces the camera.
  const W = HALF.W, lean = 0.7, zBack = -0.008;
  const flat = place(toastHalf(flags.butter, seed), { p: [0, y0 + 0.005, zBack + W / 2] });
  const tipped = place(toastHalf(flags.butter, seed + 1), { p: [0, 0, -W / 2] }); // origin on its front bottom edge
  const pivot = group([tipped], { p: [0.012, y0 + 0.005 + W * Math.sin(lean), zBack], r: [-lean, 0, 0] });
  g.add(group([flat, pivot], { p: [0, 0, 0.012], r: [0, 0.12, 0] }));
  return g;
}

// 生熟蛋 half-boiled eggs cracked into a saucer, with dark soy and white pepper.
function eggs(flags, seed) {
  const W = C.ceramic, B = C.enamelGreen, g = group([], null, 'dish-eggs'), R = rng(seed);
  g.add(part(lathe([
    [0, 0, W], [0.062, 0, W], [0.068, 0.006, W], [0.118, 0.03, W], [0.128, 0.036, W], [0.127, 0.041, W], [0.121, 0.039, W],
    [0.121, 0.039, B], [0.108, 0.033, B], [0.108, 0.033, W], [0.078, 0.016, W], [0, 0.012, W],
  ], 36), null, 'gloss'));
  // runny, half-set white filling the saucer, a cloud of set white round each yolk
  const y0 = 0.014, p1 = R() * TAU, yolks = [[-0.03, -0.03], [0.022, 0.03]];
  const top = (x, z) => y0 + 0.01 + 0.002 * Math.sin(x * 60 + p1) * Math.cos(z * 55);
  g.add(part(patch(splat(0.104, seed, 0.08), (x, z, f) => top(x, z) - 0.006 * Math.pow(f, 3), (x, y, z, f) => mix(P.albumenRunny, P.albumenEdge, Math.pow(f, 2)), { fr: [0.4, 0.75, 1], seg: 22, skirt: 0.006 }), null, 'gloss'));
  yolks.forEach(([x, z], i) => {
    g.add(part(patch(splat(0.056, seed + i + 1, 0.12), (xx, zz, f) => top(xx, zz) + 0.008 * (1 - f * f), (xx, y, zz, f) => mix(P.albumen, P.albumenRunny, Math.pow(f, 3)), { fr: [0.5, 1], seg: 16, skirt: 0.004, cx: x, cz: z }), null, 'gloss'));
    g.add(part(sph(0.029, 14, 8), P.yolk, 'gloss', { p: [x, top(x, z) + 0.011, z], s: [1, 0.62, 1] }));
  });
  // a dash of dark soy: it runs off the yolks and pools in the white
  const over = (x, z) => top(x, z) + 0.007 + 0.013 * Math.max(...yolks.map(([yx, yz]) => clamp(1 - Math.hypot(x - yx, z - yz) / 0.05)));
  for (const [x, z, r, sx] of [[-0.014, -0.022, 0.03, 1], [0.04, 0.02, 0.026, 0.8], [-0.02, 0.036, 0.03, 1.3]]) {
    g.add(part(patch(splat(r, seed + x * 500, 0.22, sx, 1), (xx, zz) => over(xx, zz), (xx, y, zz, f) => mix(C.darkSoy, C.soy, Math.pow(f, 3)), { fr: [0.6, 1], seg: 12, skirt: 0.003, cx: x, cz: z }), null, 'gloss'));
  }
  for (const [x, z, r] of [[-0.064, 0.012, 0.008], [0.004, 0.07, 0.006], [0.062, -0.022, 0.007]]) g.add(part(sph(r, 8, 4), C.darkSoy, 'gloss', { p: [x, top(x, z) + 0.001, z], s: [1, 0.4, 1] }));
  // white pepper: a dusting of specks
  const specks = [];
  for (const s of spots(10, round(0.085), R, { inner: 0.2, outer: 0.85, phase: 2.0 })) {
    const d = disc(0.0042, 5);
    d.translate(s.x, top(s.x, s.z) + 0.009, s.z);
    specks.push(paintFn(d, () => P.pepper));
  }
  g.add(part(merge(specks), null, 'matte'));
  // teaspoon: bowl in the egg, handle resting on the rim toward the cook's right
  g.add(place(spoon(0.12), { p: [0.07, 0.03, -0.03], r: [0, 0.35, 0.12] }));
  return g;
}

// Choy sum: a pale stalk opening into a dark leaf. Lies along x on y = 0.
function choySum(len, bend) {
  const pts = [[-len / 2, 0, 0], [-len * 0.1, 0.004, bend], [len / 2, 0.002, -bend * 0.5]];
  return ribbon(pts, { w: (t) => (t < 0.42 ? 0.014 : lerp(0.014, 0.04, clamp((t - 0.42) * 3.2))), h: 0.007, shape: 'flat', seg: 7, color: (t) => mix(P.choyStalk, P.choyLeaf, clamp((t - 0.3) * 4)), taper: 0.5 });
}

// 云吞面 dry wantan mee: thin noodles tossed dark with soy, char siu, choy sum, wontons.
function wantan(flags, seed) {
  const pl = plate({ rim: C.enamelGreen }), base = plateTop(0.2), g = group([pl], null, 'dish-wantan'), R = rng(seed);
  const soy = (t) => mix(K.noodle, P.noodleSoy, t);
  const heap = noodleHeap({ r: 0.122, h: 0.058, y0: 0.018, n: 17, w: 0.022, len: 0.24, curl: 1.0, tones: [soy(0.3), soy(0.48), soy(0.62)], bedColor: soy(0.6), seed, cx: 0.004, cz: -0.022 });
  g.add(heap.g);
  // char siu fanned across the top
  g.add(place(charSiuFan(4, K.charSiu, K.glaze, 'gloss', 0.95), { p: [0.036, heap.top(0.036, -0.02) - 0.006, -0.02], r: [0, 0.35, 0] }));
  // choy sum down the cook's left
  const greens = [];
  [[-0.142, -0.02, -1.25], [-0.112, -0.046, -1.05], [-0.086, -0.078, -0.8]].forEach(([x, z, ry], i) => {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, Math.max(heap.top(x, z), base(x, z)) + 0.006, z);
    greens.push(choySum(0.13, (i - 1) * 0.012).applyMatrix4(m));
  });
  g.add(part(merge(greens), null, 'gloss'));
  // wontons on the cook's side of the heap, tails trailing down to the plate
  [[-0.078, 0.046, 0.8], [-0.004, 0.08, 1.5], [0.07, 0.062, 2.25]].forEach(([x, z, ry], i) => {
    g.add(place(wonton(K.wontonSkin, K.wontonFill, 0.3, 'gloss', seed + i), { p: [x, Math.max(heap.top(x, z), base(x, z)) - 0.002, z], r: [0, ry, 0] }));
  });
  // pickled green chillies
  for (const s of spots(5, round(0.034), R, { inner: 0.2, outer: 0.95 })) {
    g.add(part(torus(0.0105, 0.0048, 5, 9), mix(P.pickledChilli, 0xffffff, R() * 0.15), 'gloss', { p: [0.138 + s.x, base(0.138 + s.x, 0.04 + s.z) + 0.004, 0.04 + s.z], r: [Math.PI / 2 + (R() - 0.5) * 0.5, 0, 0] }));
  }
  return g;
}

// A mint leaf lying along x on y = 0.
function mintLeaf(len = 0.052) {
  return ribbon([[-len / 2, 0, 0], [0, 0.006, 0.003], [len / 2, 0.002, 0]], { w: (t) => 0.034 * Math.sin(Math.PI * clamp(0.12 + t * 0.88)), h: 0.004, shape: 'flat', seg: 5, color: (t) => mix(P.mint, P.mintLight, 0.35 * Math.sin(t * Math.PI)), taper: 0.3, shade: 0.25 });
}

// 咖喱面 curry mee: orange-red broth, yellow noodles, tofu puffs, sprouts, mint, sambal.
// flags: { charsiu }
function currymee(flags, seed) {
  const b = bowl({ r: 0.172, h: 0.108, rim: C.enamelGreen }), g = group([b], null, 'dish-currymee'), R = rng(seed);
  const y0 = b.userData.foodY + 0.012, brothR = 0.153;
  g.add(part(patch(round(brothR), () => y0, (x, y, z, f) => mix(mix(K.curry, P.curryCream, 0.45), mix(K.curry, K.curryOil, 0.3), Math.pow(f, 5)), { fr: [0.4, 0.75, 1], seg: 28, skirt: 0.003 }), null, LIQUID_KIND));
  g.add(part(merge([
    spiral(0.1, 0.14, 0.6, y0 + 0.001, { w: 0.013, h: 0.0012, color: K.curryOil }, 0.9),
    spiral(0.142, 0.112, 0.45, y0 + 0.001, { w: 0.011, h: 0.0012, color: K.curryOil }, 3.9),
  ]), null, 'gloss'));
  const gold = mix(K.noodle, K.curry, 0.1);
  const heap = noodleHeap({ r: 0.098, h: 0.04, y0, n: 10, w: 0.024, len: 0.22, curl: 1.0, tones: [lighten(gold, 0.25), gold, darken(gold, 0.1)], bedColor: mix(gold, K.curry, 0.3), seed, cx: 0.012, cz: 0.004 });
  g.add(heap.g);
  // tofu puffs along the far side
  [[-0.092, -0.052, 0.3], [-0.03, -0.098, 1.1], [0.05, -0.094, 0.6]].forEach(([x, z, ry], i) => {
    g.add(group([tofuPuff(mix(K.taupok, K.curry, 0.08), 'soft', seed + i, 0.058)], { p: [x, y0 - 0.012, z], r: [0.16, ry, -0.1] }));
  });
  if (flags.charsiu) g.add(place(charSiuFan(3, K.charSiu, K.glaze, 'gloss', 0.92), { p: [0.066, heap.top(0.066, 0.05) + 0.002, 0.052], r: [0, 0.5, 0] }));
  // bean sprouts on the cook's left
  g.add(place(sprouts({ n: 6, area: round(0.05), surf: (x, z) => Math.max(y0, heap.top(x - 0.07, z + 0.07)) + 0.004, seed: seed + 3, len: 0.07 }), { p: [-0.07, 0, 0.07] }));
  // mint and a dab of sambal on top
  const tx = 0.004, tz = -0.008, ty = heap.top(tx, tz) + 0.016;
  g.add(part(merge([mintLeaf().applyMatrix4(new THREE.Matrix4().makeRotationY(0.5).setPosition(tx - 0.018, ty, tz - 0.01)), mintLeaf(0.044).applyMatrix4(new THREE.Matrix4().makeRotationY(-0.9).setPosition(tx + 0.016, ty + 0.003, tz - 0.016))]), null, 'gloss'));
  g.add(place(dab({ r: 0.026, color: darken(C.sambal, 0.12), seed }), { p: [-0.03, heap.top(-0.03, 0.03) + 0.008, 0.03] }));
  return g;
}

// 咖啡 kopi in the white cup, teaspoon on the saucer. flags: { o } = black (咖啡乌)
function kopi(flags, seed) {
  const g = drink(flags.o ? ['kopi'] : ['kopi', 'milk'], { full: true, seed });
  g.add(place(spoon(0.1, 0.015), { p: [-0.05, 0.02, 0.068], r: [0, -0.12, 0.1] }));
  return g;
}

// 拉茶 teh tarik in the glass mug under a tall head of foam.
function teh(flags, seed) {
  return drink(['teh', 'milk'], { full: true, seed });
}

// 鸳鸯 cham (coffee and tea) in the tall glass with a long spoon.
function cham(flags, seed) {
  const g = drink(['kopi', 'teh', 'milk'], { full: true, seed }), { rTop, h } = TALL_GLASS;
  // the spoon stands in the glass and leans on the rim
  const steel = lighten(C.steel, 0.25), x1 = rTop + 0.012, y1 = h + 0.022;
  g.add(part(sweep([[-rTop * 0.5, h - 0.03, 0.006], [x1, y1, 0.012]], { rx: 0.0042, ry: 0.0042, radial: 5, tubular: 2 }), steel, 'metal'));
  g.add(part(sph(0.007, 8, 5), steel, 'metal', { p: [x1, y1, 0.012] }));
  return g;
}

const DISHES = { toast, eggs, wantan, currymee, kopi, teh, cham };
export const DISH_IDS = Object.keys(DISHES);

// A finished dish or drink centred on the origin, sitting on y = 0. flags are the order
// modifiers that change how it looks (see each dish).
export function dish(id, flags = {}, seed = 7) {
  const build = DISHES[id];
  if (!build) throw new Error('unknown dish: ' + id);
  const g = bake(build(flags, seed));
  g.userData.dish = id; g.userData.flags = flags;
  return g;
}

// What is cooking in each kind of station: fn(ingredients, { cooked, burnt, seed }).
export const STATION_FOOD = { pot: potFood, grill: grillFood, bar: barFood };

/* -------------------------------------------------------------------- dev */

// Viewer stand-ins (dev/viewer.html): plain blocks the size of the real hardware
// (kopiware.js), so this module can be looked at on its own.
export function _devPot(ingredients, opts) {
  const h = 0.2, pot = bake(group([part(cyl(D.potR, D.potR, h, 32), C.steelDark, 'metal', { p: [0, h / 2, 0] })]));
  const food = potFood(ingredients, opts);
  food.position.y = h + 0.001;
  const g = group([pot, food], null, 'devPot');
  g.userData.update = food.userData.update;
  return g;
}

export function _devGrill(ingredients, opts) {
  const h = 0.12, brazier = group([part(box(D.grillW, h, D.grillD), C.charcoal, 'iron', { p: [0, h / 2, 0] })]);
  for (let i = 0; i < 9; i++) brazier.add(part(box(0.008, 0.008, D.grillD), C.steelDark, 'metal', { p: [(i - 4) * 0.062, h + 0.004, 0] }));
  const food = grillFood(ingredients, opts);
  food.position.y = h + 0.008;
  return group([bake(brazier), food], null, 'devGrill');
}

export function _devBar(ingredients, opts) {
  const tray = bake(group([part(rbox(D.barW, 0.02, D.barD, 0.008, 1), C.steel, 'metal', { p: [0, 0.01, 0] })]));
  const food = barFood(ingredients, opts);
  food.position.y = 0.02;
  return group([tray, food], null, 'devBar');
}
