// Camera framing. The game must show the same things on every screen shape: the whole
// counter (trays, woks, pass) plus the customers and room for their order slips. This
// module finds the closest camera position, at a fixed downward pitch, from which a
// list of world points all land inside a "safe" rectangle of the viewport.
import THREE from '../three.js';

const DEG = Math.PI / 180;

// Camera looks toward -Z and down by `pitch` degrees. Basis vectors in world space.
function basis(pitch) {
  const p = pitch * DEG;
  return {
    dir: new THREE.Vector3(0, -Math.sin(p), -Math.cos(p)),
    up: new THREE.Vector3(0, Math.cos(p), -Math.sin(p)),
  };
}

// points: [[x, y, z], ...] that must be visible.
// safe: { left, right, top, bottom } insets in CSS px (HUD, order slips, notches).
// Returns { position, dist, offset } or null when the insets leave no room.
export function fitView({ points, width, height, fov, pitch, safe = {} }) {
  const { dir, up } = basis(pitch);
  const tanV = Math.tan((fov * DEG) / 2), tanH = tanV * (width / height);
  const l = safe.left || 0, r = safe.right || 0, t = safe.top || 0, b = safe.bottom || 0;
  if (width - l - r < 40 || height - t - b < 40) return null;
  // safe rectangle in normalized device coordinates (-1..1, y up)
  const x0 = -1 + (2 * l) / width, x1 = 1 - (2 * r) / width;
  const y0 = -1 + (2 * b) / height, y1 = 1 - (2 * t) / height;
  // per-point coordinates relative to the world origin in the camera's axes
  const pts = points.map(([x, y, z]) => ({ x, u: y * up.y + z * up.z, d: y * dir.y + z * dir.z }));

  // With the camera at  -dir * dist + up * offset  a point's view depth is (d + dist)
  // and its height above the optical axis is (u - offset). For a given dist the allowed
  // offsets form an interval; the view fits when that interval is not empty.
  const span = (dist) => {
    let lo = -Infinity, hi = Infinity, okX = true;
    for (const p of pts) {
      const depth = p.d + dist;
      if (depth <= 0.05) return null;
      const nx = p.x / (depth * tanH);
      if (nx < x0 || nx > x1) okX = false;
      lo = Math.max(lo, p.u - y1 * depth * tanV);
      hi = Math.min(hi, p.u - y0 * depth * tanV);
    }
    return okX && lo <= hi ? [lo, hi] : null;
  };
  let near = 0.5, far = 400;
  if (!span(far)) return null;
  for (let i = 0; i < 48; i++) {
    const mid = (near + far) / 2;
    if (span(mid)) far = mid; else near = mid;
  }
  const [lo, hi] = span(far);
  return { dist: far, lo, hi, dir, up };
}

// Place `camera` from a fitView() result. `bias` 0..1 picks where the content sits when
// there is spare room above/below it: 0 = content pushed to the top of the safe
// rectangle, 1 = pushed to the bottom.
export function applyView(camera, view, { fov, pitch, bias = 0.5, extraDist = 0 }) {
  const offset = view.lo + (view.hi - view.lo) * bias;
  camera.fov = fov;
  camera.position.copy(view.dir).multiplyScalar(-(view.dist + extraDist)).addScaledVector(view.up, offset);
  camera.rotation.set(-pitch * DEG, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return camera;
}
