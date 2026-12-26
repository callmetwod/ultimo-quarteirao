'use strict';
// Armas de fogo: mira assistida, tiro, recarga e munição

const gunInHands = () => P.hands.find((i) => i && D[i.id].gun);
const ammoFor = (w) => carried().find((i) => i.id == D[w.id].gun.ammo);
const canReload = (w) => w.load < D[w.id].gun.mag && !!ammoFor(w);
let reloading = null;

function startReload() {
  const w = gunInHands();
  if (!w || reloading || !canReload(w)) return;
  reloading = { w, t: D[w.id].gun.reload };
  snd('bag', 0.6, 1.4);
}
function finishReload(w) {
  const box_ = ammoFor(w);
  if (!box_) return;
  const n = Math.min(D[w.id].gun.mag - w.load, box_.uses);
  w.load += n;
  box_.uses -= n;
  if (box_.uses <= 0) removeFromMe(box_);
  snd('equip', 0.8, 1.3);
}

/* a mira é o centro da tela: segue o raio da câmera até achar cabeça, corpo ou parede */
const HEAD_Y = 1.58;
const aimDir = new THREE.Vector3();
function sphereHit(o, d, x, y, z, r) {
  const lx = x - o.x,
    ly = y - o.y,
    lz = z - o.z,
    t = lx * d.x + ly * d.y + lz * d.z;
  return t > 0 && lx * lx + ly * ly + lz * lz - t * t < r * r ? t : null;
}
function aimShot(w) {
  const o = C.position,
    d = C.getWorldDirection(aimDir),
    // começa a contar na altura do jogador, não lá atrás na câmera
    start = Math.max(0, (P.x - o.x) * d.x + (P.z - o.z) * d.z) + 0.4,
    end = start + D[w.id].gun.range;
  let wall = end;
  for (let t = start; t < end; t += 0.15) {
    const x = o.x + d.x * t,
      y = o.y + d.y * t,
      z = o.z + d.z * t,
      s = grid[cell(z) * G + cell(x)];
    if (y <= 0 || (s && y < WH && !seeThrough(s))) {
      wall = t;
      break;
    }
  }
  const flat = Math.hypot(d.x, d.z) || 1;
  let best = null,
    near_ = wall,
    head = false,
    soft = null,
    softT = 0,
    off = 0.7;
  for (const q of [...zombies, ...survivors]) {
    if (q.dead || Math.hypot(q.x - P.x, q.z - P.z) > D[w.id].gun.range) continue;
    const down = q.down > 0;
    let t = down ? sphereHit(o, d, q.x, 0.25, q.z, 0.55) : sphereHit(o, d, q.x, HEAD_Y, q.z, 0.23),
      isHead = !down && t != null;
    // corpo: cilindro em volta da pessoa
    const along = ((q.x - o.x) * d.x + (q.z - o.z) * d.z) / (flat * flat),
      miss = Math.abs((q.x - o.x) * d.z - (q.z - o.z) * d.x) / flat,
      y = o.y + d.y * along;
    if (t == null && !down && miss < 0.34 && y > 0 && y < 1.45) t = along;
    if (along < start - 0.4) continue;
    if (t != null) {
      if (t < near_ && sees(P, q)) {
        best = q;
        near_ = t;
        head = isHead;
      }
    } else if (
      q.mood != 'friendly' &&
      miss < off &&
      y > -0.4 &&
      y < 2.3 &&
      along < wall + 0.3 &&
      sees(P, q)
    ) {
      // ajuda pro dedo: passou raspando, conta no corpo (na cabeça só acertando de verdade)
      soft = q;
      softT = along;
      off = miss;
    }
  }
  if (!best && soft) {
    best = soft;
    near_ = softT;
  }
  const point = o.clone().addScaledVector(d, near_);
  if (best === soft && soft) point.set(soft.x, soft.down > 0 ? 0.3 : 1.15, soft.z);
  return { o: best, head, point };
}

function damageTarget(o, dmg, head) {
  blood(o.x, o.down > 0 ? 0.3 : head ? 1.6 : 1.2, o.z);
  if (o.mood) return hurtSurvivor(o, dmg, true);
  o.hp -= dmg;
  o.stun = 0.5;
  if (o.hp <= 0) kill(o);
  else if (Math.random() < 0.25) o.down = 2;
}

/* os nove chumbos abrem em leque a partir do cano */
function pellets(from, to) {
  const dist = Math.min(9, from.distanceTo(to) + 2),
    dir = to.clone().sub(from).normalize();
  return Array.from({ length: 9 }, () => {
    const d = dir.clone();
    d.x += rnd(-0.13, 0.13);
    d.y += rnd(-0.07, 0.07);
    d.z += rnd(-0.13, 0.13);
    return from.clone().addScaledVector(d.normalize(), dist * rnd(0.7, 1));
  });
}
function shoot(w) {
  const gun = D[w.id].gun;
  if (reloading) return;
  if (!w.load) {
    if (canReload(w)) return startReload();
    P.cd = 0.4;
    snd('equip', 0.5, 2);
    return say('Sem munição');
  }
  w.load--;
  P.cd = gun.cd;
  const hit = aimShot(w),
    target = hit.o,
    dist = target ? Math.hypot(target.x - P.x, target.z - P.z) : gun.range;
  const from = muzzlePoint();
  muzzle(from, ...(gun.spread ? pellets(from, hit.point) : [hit.point]));
  P.kick = gun.spread ? 0.5 : 0.28;
  const quiet = w.sil > 0; // silenciador de garrafa: abafa, não cala
  gunshot(quiet ? 0.25 : gun.spread ? 1 : 0.8, gun.spread ? 0.6 : 1);
  if (quiet && --w.sil == 0) say('O silenciador se desfez');
  shake(gun.spread ? 0.16 : 0.07);
  if (gun.spread) {
    const aim = Math.atan2(hit.point.x - P.x, hit.point.z - P.z);
    for (const o of [...zombies, ...alive()]) {
      if (o.dead || (o.mood == 'friendly' && o !== target)) continue;
      const d = Math.hypot(o.x - P.x, o.z - P.z);
      let a = Math.atan2(o.x - P.x, o.z - P.z) - aim;
      a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const head = o === target && hit.head;
      if (d < gun.range && a < 0.26 && sees(P, o))
        damageTarget(o, gun.dmg * (1 - d / 24) * (head ? 1.4 : 1), head);
    }
  } else if (target) {
    // de longe e sem fôlego erra mais; agachado firma a mira
    const chance =
      0.98 - Math.max(0, dist - 5) * 0.025 - (P.st < 20 ? 0.2 : 0) + (P.sneak ? 0.08 : 0);
    if (Math.random() < chance) {
      damageTarget(target, gun.dmg * rnd(0.85, 1.15) * (hit.head ? 2.5 : 1), hit.head);
      if (hit.head) say('Na cabeça!');
    }
  }
  noise(gun.noise * (quiet ? 0.3 : 1));
  din(quiet ? 0.8 : 3);
}

function gunsTick(dt) {
  if (!reloading) return;
  if (grab || gunInHands() !== reloading.w) reloading = null;
  else if ((reloading.t -= dt) <= 0) {
    finishReload(reloading.w);
    reloading = null;
  }
}
