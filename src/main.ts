import * as THREE from 'three';
import './style.css';
import { CFG as C } from './config';
import { make, makeSled, Kind } from './models';
import { makeGround, height, slope, bend, screenX } from './terrain';
import { initPlatform, loadBest, saveBest, share } from './platform';

const $ = (id: string) => document.getElementById(id)!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fd3ff);
scene.fog = new THREE.Fog(0x8fd3ff, 60, 140);
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 250);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
scene.add(new THREE.HemisphereLight(0xffffff, 0x88aadd, 1.8));
const sun = new THREE.DirectionalLight(0xfff2d0, 1.6);
sun.position.set(8, 20, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 45, bottom: -15 });
scene.add(sun);

// склон: всё лежит в наклонённой группе, объекты едут навстречу
const world = new THREE.Group(); world.rotation.x = -0.2; scene.add(world);
const ground = makeGround(); world.add(ground.mesh);
const sled = makeSled(); world.add(sled);
// ёлки за краями и красные вешки вдоль трассы
const flagGeo = new THREE.BoxGeometry(0.18, 1.6, 0.18), flagMat = new THREE.MeshLambertMaterial({ color: 0xff3b30 });
const border = Array.from({ length: 80 }, (_, i) => {
  const flag = i >= 48, side = i % 2 ? 1 : -1;
  const mesh: THREE.Object3D = flag ? new THREE.Mesh(flagGeo, flagMat) : make('tree');
  world.add(mesh);
  return { mesh, x: side * (flag ? 8 : 11 + Math.random() * 7), d: Math.floor((flag ? i - 48 : i) / 2) * (flag ? 10 : 7) - 10, loop: flag ? 160 : 168, lift: flag ? 0.8 : 0 };
});

// пул объектов
type Item = { kind: Kind; mesh: THREE.Group; on: boolean; x: number; d: number };
const pool: Item[] = [];
function spawn(kind: Kind, x: number, z: number) {
  let it = pool.find(p => !p.on && p.kind === kind);
  if (!it) { it = { kind, mesh: make(kind), on: false, x: 0, d: 0 }; pool.push(it); world.add(it.mesh); }
  it.on = true; it.mesh.visible = true; it.x = x; it.d = dist - z;
}
const rand = (a: number) => (Math.random() * 2 - 1) * a;
let safeX = 0, nextZ = 0, clear = 0;
function row(z: number) {
  if (clear > 0) { clear--; return; }
  const w = C.steer.halfWidth;
  safeX = THREE.MathUtils.clamp(safeX + rand(3), -w + 1, w - 1); // проходимый коридор
  if (Math.random() < C.spawn.rampChance) { spawn('ramp', safeX, z); clear = C.spawn.clearAfterRamp; return; }
  if (Math.random() < C.spawn.medkitChance) spawn('medkit', safeX, z);
  const used: number[] = [];
  for (let i = 0; i < 3; i++) {
    const x = rand(w);
    if (Math.abs(x - safeX) < C.spawn.corridor || used.some(u => Math.abs(u - x) < 2)) continue;
    used.push(x);
    spawn((['tree', 'rock', 'snowman'] as const)[Math.floor(Math.random() * 3)], x, z);
  }
}

// снежная пыль
const N = 120, pos = new Float32Array(N * 3).fill(-99);
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xbfe6ff, size: 0.25 }));
dust.frustumCulled = false; world.add(dust);
let di = 0;

const T = 160, trail = Array.from({ length: T }, () => ({ x: 0, d: -999 }));
const trailPos = new Float32Array(T * 3);
const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
const tracks = new THREE.Points(trailGeo, new THREE.PointsMaterial({ color: 0x7fa9d6, size: 0.3 }));
tracks.frustumCulled = false; world.add(tracks);
let ti = 0;

let state: 'menu' | 'play' | 'pause' | 'over' = 'menu';
let hp = 0, dist = 0, bonus = 0, speed = 0, boost = 0, invuln = 0, shake = 0, best = 0, runs = 0;
let y = 0, vy = 0, vx = 0, momentum = 0, air = false, angle = 0, trickDown = false, targetX = 0;
const keys = new Set<string>();
const score = () => Math.floor(dist + bonus);
function pop(text: string) {
  const d = document.createElement('div'); d.className = 'pop'; d.textContent = text;
  document.body.append(d); setTimeout(() => d.remove(), 900);
}
function screen(title: string, info: string, button: string, canShare = false) {
  $('title').textContent = title; $('info').textContent = info; $('play').textContent = button;
  $('share').hidden = !canShare; $('screen').hidden = false;
}
function start() {
  if (state !== 'pause') {
    pool.forEach(p => { p.on = false; p.mesh.visible = false; });
    hp = C.hp.max; dist = bonus = boost = invuln = shake = vx = vy = momentum = angle = safeX = clear = targetX = 0;
    speed = C.speed.start; air = false; runs++; sled.position.x = 0; y = height(0, 0);
    trail.forEach(t => t.d = -999);
    for (nextZ = -35; nextZ > -C.spawn.far; nextZ -= C.spawn.row) row(nextZ);
    nextZ += C.spawn.row;
  }
  keys.clear(); trickDown = false; state = 'play'; $('screen').hidden = true;
}
function finish() {
  state = 'over';
  const record = score() > best;
  if (record) { best = score(); saveBest(best); }
  screen(record ? 'Новый рекорд!' : 'Приехали', `Дистанция: ${Math.floor(dist)} м\nОчки: ${score()}\nРекорд: ${best}\nЗаезд №${runs}`, 'Ещё раз', true);
}
function damage(n: number) { hp -= n; invuln = C.hp.invuln; shake = 0.5; pop(`−${n}`); if (hp <= 0) { hp = 0; finish(); } }
function land() {
  air = false;
  const turn = Math.PI * 2;
  const off = Math.abs(angle - Math.round(angle / turn) * turn) * 180 / Math.PI;
  const spins = Math.round(Math.abs(angle) / turn);
  if (off > C.jump.tolerance) damage(C.hp.badLanding);
  else if (spins > 0) { bonus += spins * C.jump.trickPoints; boost = C.speed.boostTime; pop(`Трюк! +${spins * C.jump.trickPoints}`); }
  angle = 0;
}

// управление: один палец рулит, кнопка «Крутить» работает вторым
let dragX: number | null = null, dragId = -1;
addEventListener('pointerdown', e => { if (e.target !== $('trick')) { dragX = e.clientX; dragId = e.pointerId; } });
addEventListener('pointermove', e => {
  if (dragX === null || e.pointerId !== dragId) return;
  targetX = THREE.MathUtils.clamp(targetX + (e.clientX - dragX) / innerWidth * C.steer.halfWidth * 2 * C.steer.dragFactor, -C.steer.halfWidth, C.steer.halfWidth);
  dragX = e.clientX;
});
for (const ev of ['pointerup', 'pointercancel'] as const) addEventListener(ev, e => { if (e.pointerId === dragId) dragX = null; });
$('trick').addEventListener('pointerdown', e => { $('trick').setPointerCapture(e.pointerId); trickDown = true; });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('trick').addEventListener(ev, () => trickDown = false);
$('trick').addEventListener('contextmenu', e => e.preventDefault());
const isTrick = (k: string) => k === ' ' || k === 'ArrowUp';
addEventListener('keydown', e => { if (isTrick(e.key)) trickDown = true; else if (e.key.startsWith('Arrow')) keys.add(e.key); });
addEventListener('keyup', e => { if (isTrick(e.key)) trickDown = false; else keys.delete(e.key); });
$('play').onclick = start;
$('share').onclick = () => share(`Мой результат в «Санках с горы»: ${score()} очков. Побьёшь?`);

function update(dt: number) {
  speed = Math.min(C.speed.max, speed + C.speed.accel * dt);
  boost -= dt; invuln -= dt;
  // разгон под горку, торможение в подъём
  if (!air) momentum -= (slope(sled.position.x, dist) * C.terrain.slopeBoost + momentum * 0.6) * dt;
  const v = Math.max(8, speed + momentum) * (boost > 0 ? C.speed.boost : 1);
  const step = v * dt;
  dist += step;
  const w = C.steer.halfWidth;
  targetX = THREE.MathUtils.clamp(targetX + (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * C.steer.max * dt, -w, w);
  // инерция и занос в виражах
  if (!air) {
    const curve = bend(dist + 1) - 2 * bend(dist) + bend(dist - 1);
    vx += ((targetX - sled.position.x) * 60 - vx * 12 - curve * v * v * C.terrain.drift) * dt;
    vx = THREE.MathUtils.clamp(vx, -C.steer.max, C.steer.max);
  }
  sled.position.x = THREE.MathUtils.clamp(sled.position.x + vx * dt, -w - 0.5, w + 0.5);

  const g = height(sled.position.x, dist);
  const free = y + (vy - C.jump.gravity * dt) * dt; // где были бы санки без опоры
  if (air) {
    vy -= C.jump.gravity * dt; y = free; if (trickDown && y - g > 0.3) angle += C.jump.spin * dt;
    else { // помощь: отпустил кнопку, и санки сами доворачиваются до ближайшего положения
      const turn = Math.PI * 2, goal = Math.round(angle / turn) * turn, max = C.jump.spin * dt;
      angle += THREE.MathUtils.clamp(goal - angle, -max, max);
    }
    if (y <= g) { shake = Math.min(0.35, Math.abs(vy) * 0.02); y = g; vy = 0; land(); }
  } else if (free > g + 0.004) { air = true; y = free; vy -= C.jump.gravity * dt; } // гребень
  else { vy = (g - y) / dt; y = g; }
  sled.position.y = y;
  sled.rotation.set(air ? 0 : Math.atan(slope(sled.position.x, dist)), air ? angle : -vx * 0.05, -vx * 0.02, 'YXZ');
  sled.visible = invuln <= 0 || Math.floor(invuln * 10) % 2 === 0;

  nextZ += step;
  while (nextZ > -C.spawn.far + C.spawn.row) { nextZ -= C.spawn.row; row(nextZ); }
  for (const p of pool) {
    if (!p.on) continue;
    const z = dist - p.d, reach = p.kind === 'ramp' ? 2.3 : 1.4;
    if (y - height(sled.position.x, dist) < 1 && Math.abs(z) < 1.2 && Math.abs(p.x - sled.position.x) < reach) {
      if (p.kind === 'ramp') { if (!air) { air = true; vy = C.jump.velocity; } }
      else if (p.kind === 'medkit') { hp = Math.min(C.hp.max, hp + C.hp.medkit); pop(`+${C.hp.medkit}`); p.on = p.mesh.visible = false; }
      else if (invuln <= 0) { momentum = -6; damage(C.hp[p.kind]); }
    }
    if (z > 12) p.on = p.mesh.visible = false;
  }

  if (!air) for (const side of [-0.6, 0.6]) { trail[ti] = { x: sled.position.x + side, d: dist - 1 }; ti = (ti + 1) % T; }
  for (let i = 0; i < N; i++) { pos[i * 3 + 1] += dt; pos[i * 3 + 2] += step * 0.5; }
  if (!air) for (let k = 0; k < 2; k++, di = (di + 1) % N) pos.set([sled.position.x + rand(0.8), y + 0.1, 1], di * 3);
  dustGeo.attributes.position.needsUpdate = true;
}

// расставляем всё по рельефу и виражам
function place() {
  ground.update(dist);
  const put = (m: THREE.Object3D, x: number, d: number, lift = 0) => m.position.set(screenX(x, d, dist), height(x, d) + lift, dist - d);
  pool.forEach(p => p.on && put(p.mesh, p.x, p.d));
  border.forEach(b => {
    if (dist === 0 && b.d > b.loop) b.d %= b.loop;
    while (dist - b.d > 14) b.d += b.loop;
    while (b.d - dist > b.loop) b.d -= b.loop;
    put(b.mesh, b.x, b.d, b.lift);
  });
  trail.forEach((t, i) => trailPos.set([screenX(t.x, t.d, dist), height(t.x, t.d) + 0.05, dist - t.d], i * 3));
  trailGeo.attributes.position.needsUpdate = true;
  sun.target.position.set(0, 0, -10); sun.target.updateMatrixWorld();
}

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (state === 'play') update(dt);
  shake = Math.max(0, shake - dt);
  place();
  const cy = state === 'menu' ? height(0, 0) : y;
  camera.position.set(sled.position.x * 0.7 + rand(shake), 4.6 + cy * 0.8 + rand(shake), 7.5);
  camera.lookAt(sled.position.x * 0.5 + (bend(dist + 25) - bend(dist)) * 0.5, cy * 0.5 - 1.5, -10);
  const fov = 65 + (state === 'play' ? THREE.MathUtils.clamp(speed + momentum - C.speed.start, 0, 20) * 0.7 + (boost > 0 ? 8 : 0) : 0);
  camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
  if (state === 'menu') sled.position.y = cy;
  $('trick').classList.toggle('ready', air);
  $('score').textContent = String(score());
  $('best').textContent = `Рекорд ${best}`;
  (document.querySelector('#hp i') as HTMLElement).style.width = `${hp}%`;
  renderer.render(scene, camera);
});

initPlatform(() => { if (state === 'play') { state = 'pause'; screen('Пауза', 'Заезд ждёт тебя', 'Продолжить'); } })
  .then(loadBest).then(v => { best = Math.max(best, v); });
