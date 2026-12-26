// The one place the game gets three.js (r182) from. Import it as:  import THREE from './three.js'
//
// The copy in vendor/ travels with the game, so it does not depend on anyone else's
// server. Two public CDNs are a fallback for a page published without that folder.
const VERSION = '0.182.0';
const SOURCES = [
  new URL('../vendor/three/three.module.min.js', import.meta.url).href,
  `https://cdn.jsdelivr.net/npm/three@${VERSION}/build/three.module.min.js`,
  `https://unpkg.com/three@${VERSION}/build/three.module.min.js`,
];

let THREE = null, failure = null;
for (const url of SOURCES) {
  try { THREE = await import(url); break; } catch (e) { failure = e; }
}
if (!THREE) throw failure || new Error('three.js could not be loaded');

export default THREE;
