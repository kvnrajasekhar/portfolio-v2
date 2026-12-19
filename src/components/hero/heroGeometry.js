import * as THREE from 'three';

export function sculptureScale(width, height) {
  return width < 768 ? Math.min(.85, width / Math.max(1, height) * .95) : width < 1024 ? .85 : 1;
}

// Sample the actual front-face triangles so tiles never fill a glyph's counters.
export function sampleGlyphFace(geometry, count, seed = 7) {
  const p = geometry.attributes.position;
  const n = geometry.attributes.normal;
  const faces = [];
  let area = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    if (n.getZ(i) < .99) continue;
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i+1); c.fromBufferAttribute(p, i+2);
    const weight = ab.subVectors(b,a).cross(ac.subVectors(c,a)).length() / 2;
    if (weight > 0) { area += weight; faces.push({ i, end: area }); }
  }
  if (!faces.length) return [];
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  return Array.from({ length: count }, () => {
    const weight = random() * area;
    const face = faces.find(f => f.end >= weight);
    a.fromBufferAttribute(p, face.i); b.fromBufferAttribute(p, face.i+1); c.fromBufferAttribute(p, face.i+2);
    const u = Math.sqrt(random()), v = random();
    return a.clone().multiplyScalar(1-u).addScaledVector(b,u*(1-v)).addScaledVector(c,u*v);
  });
}
