// The one place the game gets three.js (r182) from. Import it as:  import THREE from './three.js'
//
// Published pages load the library from a public CDN and fall back to a second one if
// the first cannot be reached. On a developer's machine (and in Node tests) the copy
// in vendor/ is used, so no network is needed.
const VERSION = '0.182.0';
const local = typeof location === 'undefined' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const SOURCES = local
  ? ['../vendor/three/three.module.min.js']
  : [`https://cdn.jsdelivr.net/npm/three@${VERSION}/build/three.module.min.js`, `https://unpkg.com/three@${VERSION}/build/three.module.min.js`];

let THREE = null, failure = null;
for (const url of SOURCES) {
  try { THREE = await import(url); break; } catch (e) { failure = e; }
}
if (!THREE) throw failure || new Error('three.js could not be loaded');

export default THREE;
