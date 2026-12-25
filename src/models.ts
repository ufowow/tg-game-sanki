import * as THREE from 'three';
const mats = new Map<number, THREE.Material>();
const mat = (c: number) => mats.get(c) ?? mats.set(c, new THREE.MeshLambertMaterial({ color: c, flatShading: true })).get(c)!;
function part(g: THREE.Group, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const ball = (r: number) => new THREE.SphereGeometry(r, 12, 10);
const cone = (r: number, h: number) => new THREE.ConeGeometry(r, h, 9);

export type Kind = 'tree' | 'rock' | 'snowman' | 'medkit' | 'ramp';
const cyl = (a: number, b: number, h: number) => new THREE.CylinderGeometry(a, b, h, 10);
const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 4, 10);
export function make(kind: Kind) {
  const g = new THREE.Group();
  if (kind === 'tree') {
    part(g, cyl(0.22, 0.34, 1), 0x7a4a28, 0, 0.5);
    [[1.45, 1.35], [1.15, 2.15], [0.85, 2.9], [0.52, 3.55]].forEach(([r, y], i) => {
      part(g, cone(r, 1.25), i % 2 ? 0x23915a : 0x1b7a4e, 0, y).rotation.y = i;
      part(g, cone(r * 0.55, 0.55), 0xf4fbff, 0, y + 0.38).rotation.y = i;
    });
    g.scale.setScalar(0.85 + Math.random() * 0.35);
  } else if (kind === 'rock') {
    for (const [r, x, y, z] of [[0.95, 0, 0.55, 0], [0.55, 0.8, 0.3, 0.3], [0.4, -0.8, 0.2, 0.4]])
      part(g, new THREE.DodecahedronGeometry(r), 0x6f7a8c, x, y, z).rotation.set(x, r, z);
    part(g, ball(0.7), 0xf4fbff, 0, 1.1).scale.set(1, 0.35, 1);
  } else if (kind === 'snowman') {
    part(g, ball(0.8), 0xffffff, 0, 0.7); part(g, ball(0.56), 0xffffff, 0, 1.7); part(g, ball(0.4), 0xffffff, 0, 2.45);
    part(g, cone(0.09, 0.5), 0xff8a1e, 0, 2.43, 0.58).rotation.x = Math.PI / 2;
    for (const x of [-0.15, 0.15]) part(g, ball(0.06), 0x202830, x, 2.58, 0.37);
    for (const y of [1.55, 1.85]) part(g, ball(0.07), 0x202830, 0, y, 0.56);
    for (const x of [-0.85, 0.85]) part(g, cyl(0.04, 0.05, 1), 0x7a4a28, x, 1.95).rotation.z = x > 0 ? -1 : 1;
    part(g, cyl(0.44, 0.44, 0.16), 0xe8384f, 0, 2.13);
    part(g, cyl(0.45, 0.45, 0.06), 0x202830, 0, 2.77); part(g, cyl(0.27, 0.27, 0.45), 0x202830, 0, 3);
  } else if (kind === 'medkit') {
    part(g, box(1.1, 0.85, 0.6), 0xe8384f, 0, 0.8);
    part(g, new THREE.TorusGeometry(0.25, 0.07, 6, 10, Math.PI), 0x202830, 0, 1.22);
    part(g, box(0.6, 0.18, 0.05), 0xffffff, 0, 0.8, 0.33); part(g, box(0.18, 0.6, 0.05), 0xffffff, 0, 0.8, 0.33);
  } else {
    part(g, box(3.6, 0.3, 3), 0xffb000, 0, 0.45).rotation.x = 0.3;
    for (const z of [-0.8, 0.1, 1]) part(g, box(3.62, 0.04, 0.3), 0xe8384f, 0, 0.62 - z * 0.3, z).rotation.x = 0.3;
  }
  return g;
}
export function makeSled() {
  const g = new THREE.Group();
  for (const x of [-0.62, 0.62]) {
    part(g, box(0.12, 0.1, 2.1), 0x10325c, x, 0.07);
    part(g, new THREE.TorusGeometry(0.28, 0.06, 6, 10, Math.PI / 2), 0x10325c, x, 0.35, -1.05).rotation.set(0, -Math.PI / 2, Math.PI);
    for (const z of [-0.6, 0.6]) part(g, box(0.08, 0.25, 0.08), 0x10325c, x, 0.22, z);
  }
  for (const x of [-0.45, -0.15, 0.15, 0.45]) part(g, box(0.26, 0.1, 1.9), 0xc9772f, x, 0.39);
  part(g, cap(0.34, 0.35), 0xff5a36, 0, 0.95, 0.3).rotation.x = -0.15;
  for (const x of [-0.22, 0.22]) {
    part(g, cap(0.14, 0.6), 0x274b7a, x, 0.6, -0.2).rotation.x = Math.PI / 2;
    part(g, ball(0.18), 0x3a2a22, x, 0.62, -0.7);
  }
  for (const x of [-0.44, 0.44]) {
    part(g, cap(0.11, 0.45), 0xff5a36, x, 1.02, 0.08).rotation.x = 1;
    part(g, ball(0.13), 0x202830, x, 0.85, -0.22);
  }
  part(g, ball(0.34), 0xffd2a8, 0, 1.65, 0.25);
  part(g, new THREE.SphereGeometry(0.37, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x2586e8, 0, 1.73, 0.25);
  part(g, ball(0.13), 0xffffff, 0, 2.13, 0.25);
  part(g, cyl(0.3, 0.33, 0.14), 0xffd21e, 0, 1.36, 0.26);
  part(g, box(0.18, 0.08, 0.65), 0xffd21e, 0.18, 1.38, 0.72).rotation.x = -0.25;
  return g;
}
