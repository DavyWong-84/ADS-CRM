// Dev-only: somebody of the staff on a kapcai with the shop's box behind; goes toward +x.
import { THREE, part, group, place, rbox, sph, cyl, box, sweep, darken, lighten, torus } from '../../src/art/front/shape.js';
import { bike } from '../town/things.js';
const PI = Math.PI;
export function rider(color) {
  const skin = 0xe9b184, shirt = color, g = group([]), pants = 0x2c3550, b = bike(color);
  g.add(place(group([b]), { s: 1.12 }));
  // the box, with a bowl on its sides
  g.add(part(rbox(0.72, 0.66, 0.66, 0.06, 2), color, 'soft', { p: [-0.74, 1.22, 0] }), part(rbox(0.76, 0.12, 0.7, 0.05, 2), lighten(color, 0.55), 'soft', { p: [-0.74, 1.56, 0] }));
  for (const s of [-1, 1]) g.add(part(cyl(0.19, 0.19, 0.03, 18), 0xfff6e2, 'glow', { p: [-0.74, 1.22, s * 0.34], r: [PI / 2, 0, 0] }));
  g.add(part(cyl(0.19, 0.19, 0.03, 18), 0xfff6e2, 'glow', { p: [-1.11, 1.22, 0], r: [0, 0, PI / 2] }));
  // body, legs, arms
  g.add(part(rbox(0.42, 0.62, 0.52, 0.16, 3), shirt, 'soft', { p: [-0.12, 1.2, 0], r: [0, 0, -0.12] }), part(rbox(0.1, 0.5, 0.4, 0.05, 2), 0xfff6e2, 'soft', { p: [0.08, 1.2, 0], r: [0, 0, -0.12] }));
  for (const s of [-1, 1]) {
    g.add(part(sweep([[-0.18, 0.98, s * 0.14], [0.16, 0.92, s * 0.24], [0.2, 0.62, s * 0.24], [0.16, 0.4, s * 0.24]], { rx: 0.115, radial: 10, tubular: 12 }), pants, 'soft'), part(rbox(0.3, 0.13, 0.17, 0.05, 2), 0xfff6e2, 'soft', { p: [0.24, 0.34, s * 0.24] }));
    g.add(part(sweep([[-0.06, 1.42, s * 0.26], [0.12, 1.26, s * 0.36], [0.36, 1.2, s * 0.3]], { rx: 0.085, radial: 9, tubular: 10 }), shirt, 'soft'), part(sph(0.1, 12, 9), skin, 'soft', { p: [0.39, 1.2, s * 0.29] }));
  }
  // head and helmet: the face looks up a little, for it is seen from above
  g.add(part(sph(0.35, 22, 16), skin, 'soft', { p: [0.08, 1.8, 0] }), part(sph(0.385, 24, 16), color, 'gloss', { p: [-0.07, 1.93, 0], s: [0.98, 0.84, 1], r: [0, 0, 0.35] }));
  g.add(part(rbox(0.16, 0.06, 0.5, 0.03, 2), darken(color, 0.25), 'soft', { p: [0.24, 2.12, 0], r: [0, 0, 0.35] }), part(rbox(0.6, 0.05, 0.12, 0.02, 1), 0xfff6e2, 'soft', { p: [-0.1, 2.24, 0], r: [0, 0, 0.3] }));
  for (const s of [-1, 1]) g.add(part(sph(0.055, 10, 8), 0x2a1a14, 'gloss', { p: [0.4, 1.88, s * 0.13] }), part(sph(0.06, 8, 6), 0xf59a8a, 'soft', { p: [0.39, 1.76, s * 0.2], s: [0.5, 0.7, 1] }));
  return g;
}
