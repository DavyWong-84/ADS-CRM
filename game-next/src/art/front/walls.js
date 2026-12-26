// What the houses of the street are made of: the times of day, tiled floors and roofs, louvres
// and shuttered windows, strings of bulbs.
import { THREE, C, rng, part, group, place, glow, box, rbox, cyl, sph, sweep, paintGrad, mix, darken, lighten } from './shape.js';

export const FRONT_Z = -2.3, KERB_Z = -1.72, PAVE_Y = 0.1;

export const P = {
  lineYellow: 0xd9a52c, lineWhite: 0xd8d4c8, plaster: 0xf3ead8, roofTile: 0xb55a34, timber: 0x6b4226,
  shopGlow: 0xffc46a, shopGlowDeep: 0xd9762b, windowGlow: 0xffb65c, lampWarm: 0xffb866,
  pink: 0xf2a79c, mint: 0x9fd9bd, butter: 0xf4d77c, sky: 0x9cc8ea, lilac: 0xc9b3e6,
  teal: 0x2f8f86, navy: 0x2c4f8e, moss: 0x3f7d4f, maroon: 0x9a4a38,
};

// The times of day. tone(colour, k) pulls a backdrop surface toward the air by k;
// lamps: the street's own lights are on.
export const WHEN = {
  night: { id: 'night', lamps: true, tone: (c, k) => mix(c, 0x1a1736, k), road: 0x35323f, road2: 0x45404e, pave: 0x57525c, sky: ['#0a0d2b', '#1d1a4a', '#4b2f5e', '#8a4a5a'] },
  morning: { id: 'morning', lamps: false, tone: (c, k) => mix(c, 0xe8d9c0, k * 0.22), road: 0x9a8a74, road2: 0xab9a82, pave: 0xb9a98f, sky: ['#4fb0ea', '#8fd3f2', '#d8eef0', '#fbe6bd'] },
  evening: { id: 'evening', lamps: true, tone: (c, k) => mix(c, 0x2c1b40, k * 0.85), road: 0x3f3745, road2: 0x524452, pave: 0x6a5c62, sky: ['#141445', '#3a2468', '#8f3f6e', '#f08a55'] },
};

/* ---------------------------------------------------------------- helpers */

export function noShadow(o) { o.traverse((m) => { m.castShadow = false; }); return o; }
export function fitWidth(mesh, maxW) {
  const w = mesh.geometry.parameters.width;
  if (w > maxW) mesh.scale.setScalar(maxW / w);
  return mesh;
}
// A soft patch of light that faces +z (or lies flat with r), for light on a wall or floor.
export function wash(color, w, h, opacity, t) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
    map: glow(color).material.map, color, opacity, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
  }));
  m.userData.noBake = m.userData.noOutline = true; m.renderOrder = 4;
  return place(m, t);
}

// A rectangle cut into nu x nv flat-coloured cells; faces du x dv.
export function cells(origin, du, dv, nu, nv, colorAt) {
  const pos = [], col = [], idx = [], o = new THREE.Vector3(...origin), a = new THREE.Vector3(...du), b = new THREE.Vector3(...dv);
  const p = new THREE.Vector3(), mid = new THREE.Vector3();
  for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
    const n = pos.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      p.copy(o).addScaledVector(a, (iu + u) / nu).addScaledVector(b, (iv + v) / nv);
      pos.push(p.x, p.y, p.z);
    }
    mid.copy(o).addScaledVector(a, (iu + 0.5) / nu).addScaledVector(b, (iv + 0.5) / nv);
    const c = colorAt(iu, iv, mid);
    for (let k = 0; k < 4; k++) col.push(c.r, c.g, c.b);
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Tiled floor in a checker of two colours: x0..x1, z0..z1 at height y.
export function checker(x0, x1, z0, z1, y, size, colors, kind = 'gloss', seed = 3) {
  const R = rng(seed), cs = colors.map((c) => new THREE.Color(c)), c = new THREE.Color();
  const nx = Math.round((x1 - x0) / size), nz = Math.round((z1 - z0) / size);
  const m = part(cells([x0, y, z0], [0, 0, z1 - z0], [x1 - x0, 0, 0], nz, nx, (iz, ix) => c.copy(cs[(ix + iz) % cs.length]).offsetHSL(0, 0, (R() - 0.5) * 0.03)), null, kind);
  m.castShadow = false;
  return m;
}
// Horizontal stripes on a plane facing +z: timber louvres.
export function louvres(w, h, n, color) {
  const a = new THREE.Color(color), b = new THREE.Color(lighten(color, 0.22));
  return cells([-w / 2, -h / 2, 0], [w, 0, 0], [0, h, 0], 1, n, (iu, iv) => (iv % 2 ? a : b));
}
// Pitched roof plane of tile rows: eave at y = 0, z = 0, climbing toward -z. Each row is half a
// tube with a knob at the eave.
const ROW = [-1, -0.62, 0, 0.62, 1].map((u) => [u, Math.sqrt(1 - u * u)]);
export function tileRoof(w, len, slope, color) {
  const n = Math.round(w / 0.24), r = 0.056, pos = [], nor = [], col = [], idx = [], shades = [darken(color, 0.06), color, lighten(color, 0.1)].map((c) => new THREE.Color(c));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n), at = pos.length / 3, knob = 0.07, put = (px, py, pz, nx, ny, nz, c) => { pos.push(px, py, pz); nor.push(nx, ny, nz); col.push(c.r, c.g, c.b); };
    for (const z of [0, -len]) for (const [u, v] of ROW) put(x + u * r, 0.035 + v * r, z, u, v, 0, shades[i % 2]);
    for (let k = 0; k < 4; k++) idx.push(at + k, at + k + 6, at + k + 5, at + k, at + k + 1, at + k + 6);
    for (const [u, v] of ROW) put(x + u * knob, 0.03 + v * knob, -0.03, u * 0.8, v * 0.8, 0.5, shades[2]);
    put(x, 0.03, 0.075, 0, 0.2, 1, shades[2]);
    for (let k = 0; k < 4; k++) idx.push(at + 10 + k, at + 15, at + 11 + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return group([part(box(w, 0.07, len), darken(color, 0.25), 'matte', { p: [0, 0, -len / 2] }), part(g, null, 'matte')], { r: [slope, 0, 0] });
}
// A sagging string between two points; hang(i) builds what hangs at each of the n stops.
export function stringBetween(a, b, sag, n, hang, { color = 0x1a1820, r = 0.012 } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = group([]);
  const at = (s) => { const p = A.clone().lerp(B, s); p.y -= sag * 4 * s * (1 - s); return p; };
  g.add(part(sweep(Array.from({ length: 11 }, (_, i) => at(i / 10)), { rx: r, radial: 4, tubular: 24, caps: false }), color, 'matte'));
  for (let i = 0; i < n; i++) { const o = hang(i); if (!o) continue; o.position.copy(at((i + 0.5) / n)); g.add(o); }
  return noShadow(g);
}
export const WARM = [0xffe3a6];
export const PARTY = [C.bulb, C.lanternRed, C.bulb, C.plasticGreen, C.bulb, C.plasticYellow, C.bulb, 0x4f9bff];
export const festoonBulb = (colors = PARTY, r = 0.055, halo = 0.3) => (i) => {
  const c = colors[i % colors.length];
  return group([
    part(cyl(0.02, 0.024, 0.05, 7), 0x1a1820, 'soft', { p: [0, -0.02, 0] }),
    part(sph(r, 9, 7), lighten(c, 0.25), 'glow', { p: [0, -0.045 - r, 0] }),
    halo ? glow(c, halo, 0.55, { p: [0, -0.045 - r, 0] }) : null,
  ]);
};

/* -------------------------------------------------------------- shophouse */

export function shutterWindow({ w, h, color, trim, open, T, lit, arch = true }) {
  const g = group([
    part(box(w + 0.16, h + 0.14, 0.06), trim, 'matte', { p: [0, 0, 0.01] }),
    part(rbox(w + 0.3, 0.08, 0.18, 0.02, 1), trim, 'matte', { p: [0, -h / 2 - 0.1, 0.06] }),
  ]);
  if (arch) {
    g.add(part(cyl(w / 2 + 0.08, w / 2 + 0.08, 0.06, 22), trim, 'matte', { p: [0, h / 2 + 0.05, 0], r: [Math.PI / 2, 0, 0] }));
    g.add(part(cyl(w / 2 - 0.02, w / 2 - 0.02, 0.07, 22), open && lit ? P.windowGlow : T.tone(open ? 0xcfe6ea : color, 0.35), open && lit ? 'glow' : 'soft', { p: [0, h / 2 + 0.05, 0.005], r: [Math.PI / 2, 0, 0] }));
    for (const a of [-0.8, 0, 0.8]) g.add(part(box(0.022, w / 2, 0.02), trim, 'matte', { p: [Math.sin(a) * w * 0.24, h / 2 + 0.05 + Math.cos(a) * w * 0.24, 0.045], r: [0, 0, -a] }));
    g.add(part(box(w + 0.04, 0.05, 0.05), trim, 'matte', { p: [0, h / 2 + 0.03, 0.04] }));
  }
  if (open) {
    const room = lit ? paintGrad(box(w, h, 0.02), P.shopGlowDeep, P.windowGlow) : paintGrad(box(w, h, 0.02), 0x8fb0b4, 0xd9ecec);
    g.add(part(room, null, lit ? 'glow' : 'soft', { p: [0, 0, 0.035] }));
    for (const s of [-1, 1]) g.add(part(rbox(w * 0.24, h, 0.03, 0.015, 1), lit ? 0xffdf9c : 0xfff6e4, lit ? 'glow' : 'matte', { p: [s * w * 0.36, 0, 0.05] })); // curtains
  }
  for (const s of [-1, 1]) {
    const leaf = group([
      part(rbox(w / 2 - 0.01, h, 0.035, 0.01, 1), T.tone(darken(color, 0.12), 0.28), 'soft', { p: [(w / 4) * s, 0, -0.02] }),
      part(louvres(w / 2 - 0.09, h - 0.1, 11, T.tone(color, 0.26)), null, 'soft', { p: [(w / 4) * s, 0, 0.001] }),
    ]);
    g.add(group([leaf], open ? { p: [(w / 2) * s * 0.54, 0, 0.13], r: [0, -s * 1.05, 0] } : { p: [0, 0, 0.065] }));
  }
  return g;
}
