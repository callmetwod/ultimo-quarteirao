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

// quem está na mira: inimigo mais alinhado; gente amigável só se apontar direto nela
function aimTarget(w) {
  const range = D[w.id].gun.range;
  let best = null,
    score = 1e9,
    innocent = null;
  for (const o of [...zombies, ...survivors]) {
    if (o.dead) continue;
    const d = Math.hypot(o.x - P.x, o.z - P.z);
    if (d > range) continue;
    let a = Math.atan2(o.x - P.x, o.z - P.z) - P.yaw;
    a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    const friend = o.mood == 'friendly';
    if (a > (friend ? 0.08 : 0.42) || !sees(P, o)) continue;
    if (friend) innocent = o;
    else if (a * 12 + d * 0.4 < score) {
      score = a * 12 + d * 0.4;
      best = o;
    }
  }
  return best || innocent;
}

function damageTarget(o, dmg) {
  blood(o.x, o.down > 0 ? 0.3 : 1.2, o.z);
  if (o.mood) return hurtSurvivor(o, dmg, true);
  o.hp -= dmg;
  o.stun = 0.5;
  if (o.hp <= 0) kill(o);
  else if (Math.random() < 0.25) o.down = 2;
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
  const target = aimTarget(w),
    dist = target ? Math.hypot(target.x - P.x, target.z - P.z) : gun.range;
  const end = target
    ? { x: target.x, z: target.z }
    : { x: P.x + Math.sin(P.yaw) * dist, z: P.z + Math.cos(P.yaw) * dist };
  muzzle(end);
  gunshot(gun.spread ? 1 : 0.8, gun.spread ? 0.6 : 1);
  shake(gun.spread ? 0.16 : 0.07);
  if (target) {
    // de longe e sem fôlego erra mais; agachado firma a mira
    const chance = 0.96 - dist * 0.028 - (P.st < 20 ? 0.2 : 0) + (P.sneak ? 0.1 : 0);
    const head = !gun.spread && Math.random() < (P.sneak ? 0.35 : 0.2);
    if (gun.spread) {
      for (const o of [...zombies, ...alive()]) {
        if (o.dead || (o.mood == 'friendly' && o !== target)) continue;
        const d = Math.hypot(o.x - P.x, o.z - P.z);
        let a = Math.atan2(o.x - P.x, o.z - P.z) - P.yaw;
        a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
        if (d < gun.range && a < 0.3 && sees(P, o)) damageTarget(o, gun.dmg * (1 - d / 24));
      }
    } else if (Math.random() < chance) {
      damageTarget(target, gun.dmg * rnd(0.85, 1.15) * (head ? 2.2 : 1));
      if (head) say('Na cabeça!');
    }
  }
  noise(gun.noise);
  din(3);
}

function gunsTick(dt) {
  if (!reloading) return;
  if (grab || gunInHands() !== reloading.w) reloading = null;
  else if ((reloading.t -= dt) <= 0) {
    finishReload(reloading.w);
    reloading = null;
  }
}
