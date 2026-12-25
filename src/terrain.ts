import * as THREE from 'three';
import { CFG as C } from './config';
// d: пройденный путь, x: поперёк трассы
export const bend = (d: number) => C.terrain.bend * Math.sin(d * 0.018);
export function height(x: number, d: number) {
  const ridge = (((d % C.terrain.ridgeEvery) + C.terrain.ridgeEvery) % C.terrain.ridgeEvery) - C.terrain.ridgeEvery * 0.66;
  const bank = Math.max(0, Math.abs(x) - 7.5);
  return 1.2 * Math.sin(d * 0.045) + 0.45 * Math.sin(d * 0.13 + x * 0.25) + 0.25 * Math.sin(x * 0.6) * Math.sin(d * 0.21)
    + C.terrain.ridge * Math.exp(-ridge * ridge / 8) + Math.min(bank * bank * 0.25, 5);
}
export const slope = (x: number, d: number) => (height(x, d + 0.5) - height(x, d - 0.5));
export const screenX = (x: number, d: number, dist: number) => x + bend(d) - bend(dist);

const CELL = 1.5;
export function makeGround() {
  const geo = new THREE.PlaneGeometry(90, 210, 45, 140); geo.rotateX(-Math.PI / 2);
  const base = Float32Array.from(geo.attributes.position.array);
  const color = new THREE.BufferAttribute(new Float32Array(base.length), 3); geo.setAttribute('color', color);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.receiveShadow = true; mesh.frustumCulled = false;
  const c = new THREE.Color(), snow = new THREE.Color(0xffffff), shade = new THREE.Color(0x8fbbe8);
  function update(dist: number) {
    const p = geo.attributes.position as THREE.BufferAttribute;
    const off = dist % CELL;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2] - 80 + off, d = dist - z;
      p.setXYZ(i, screenX(x, d, dist), height(x, d), z);
      const stripe = Math.floor(d / 6) % 2 ? 0.1 : 0;
      c.copy(snow).lerp(shade, THREE.MathUtils.clamp(0.2 + stripe - slope(x, d) * 1.2 + (Math.abs(x) > 8 ? 0.25 : 0), 0, 1));
      color.setXYZ(i, c.r, c.g, c.b);
    }
    p.needsUpdate = color.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return { mesh, update };
}
