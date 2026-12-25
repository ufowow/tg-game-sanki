import * as THREE from 'three';
const mats = new Map<number, THREE.Material>();
const mat = (c: number) => mats.get(c) ?? mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c)!;
function part(g: THREE.Group, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const ball = (r: number) => new THREE.SphereGeometry(r, 12, 10);
const cone = (r: number, h: number) => new THREE.ConeGeometry(r, h, 9);

export type Kind = 'tree' | 'rock' | 'snowman' | 'medkit' | 'ramp';
export function make(kind: Kind) {
  const g = new THREE.Group();
  if (kind === 'tree') {
    part(g, new THREE.CylinderGeometry(0.25, 0.3, 0.8), 0x8a5a32, 0, 0.4);
    [[1.3, 1.4], [1, 2.2], [0.7, 2.9]].forEach(([r, y]) => part(g, cone(r, 1.4), 0x1f9e5a, 0, y));
  } else if (kind === 'rock') {
    part(g, new THREE.DodecahedronGeometry(1), 0x7d8798, 0, 0.5).scale.y = 0.75;
  } else if (kind === 'snowman') {
    part(g, ball(0.8), 0xffffff, 0, 0.7); part(g, ball(0.55), 0xffffff, 0, 1.7); part(g, ball(0.38), 0xffffff, 0, 2.45);
    part(g, cone(0.1, 0.5), 0xff8a1e, 0, 2.45, 0.5).rotation.x = Math.PI / 2;
    part(g, new THREE.CylinderGeometry(0.28, 0.28, 0.4), 0xe8384f, 0, 2.9);
  } else if (kind === 'medkit') {
    part(g, box(1.1, 0.9, 0.6), 0xe8384f, 0, 0.8);
    part(g, box(0.6, 0.18, 0.05), 0xffffff, 0, 0.8, 0.33); part(g, box(0.18, 0.6, 0.05), 0xffffff, 0, 0.8, 0.33);
  } else {
    part(g, box(3.6, 0.3, 3), 0xffb000, 0, 0.45).rotation.x = 0.3;
  }
  return g;
}
export function makeSled() {
  const g = new THREE.Group();
  for (const x of [-0.6, 0.6]) part(g, box(0.14, 0.14, 2.2), 0x10325c, x, 0.1);
  part(g, box(1.3, 0.2, 1.8), 0xc9772f, 0, 0.35);
  part(g, box(0.8, 0.8, 0.55), 0xff5a36, 0, 0.85, 0.2);
  part(g, ball(0.38), 0xffd2a8, 0, 1.55, 0.2);
  part(g, cone(0.4, 0.55), 0x2586e8, 0, 2, 0.2);
  return g;
}
