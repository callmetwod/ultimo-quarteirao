'use strict';
// Comportamento dos zumbis

function spawnZ(chase) {
  let x,
    z,
    t = 0;
  do {
    x = Math.round(rnd(-N + 2, N - 2));
    z = Math.round(rnd(-N + 2, N - 2));
    t++;
  } while (
    t < 60 &&
    (Math.hypot(x - P.x, z - P.z) < 14 || grid[cell(z) * G + cell(x)] || indoor(x, z))
  );
  const m = person(
    0x7c8a6c,
    pick([0x4c4650, 0x5c4c3c, 0x39453f, 0x6a3a34]),
    pick([0x2b2f38, 0x3a3428]),
    true,
  );
  zombies.push({
    x,
    z,
    hp: 100,
    m,
    path: [],
    think: rnd(0, 1),
    goal: chase ? { x: P.x, z: P.z } : null,
    cd: 0,
    stun: 0,
    down: 0,
    dead: 0,
    ph: rnd(0, 6),
    aware: false,
  });
}
const indoor = (x, z) =>
  (x >= -12 && x <= -4 && z >= -11 && z <= -5) ||
  (x >= 5 && x <= 12 && z >= -12 && z <= -5) ||
  (x >= 6 && x <= 14 && z >= 7 && z <= 14) ||
  (x >= -13 && x <= -8 && z >= 8 && z <= 13);
function noise(r, x, z) {
  for (const q of zombies)
    if (!q.dead && Math.hypot(q.x - (x ?? P.x), q.z - (z ?? P.z)) < r) {
      q.goal = { x: x ?? P.x, z: z ?? P.z };
      q.think = Math.min(q.think, 0.2);
    }
}
function breakHit(o, dmg) {
  o.hp -= dmg;
  snd(90, 0.15, 'sawtooth', Math.max(0.01, 0.09 - Math.hypot(o.x - P.x, o.z - P.z) * 0.005));
  if (o.hp > 0) return;
  if (o.type) {
    if (o.planks) {
      o.planks--;
      o.g.remove(o.plankM.pop());
      o.hp = o.planks ? 60 : o.type == 'door' ? 40 : 20;
      say('Uma tábua quebrou!');
    } else {
      o.broken = true;
      if (o.glass) o.glass.visible = false;
      if (o.leaf) {
        o.leaf.rotation.y = -2;
      }
      if (o.type == 'window') o.g.scale.y = 0.5;
      say(o.type == 'door' ? 'Arrombaram uma porta!' : 'Quebraram uma janela!');
    }
  } else {
    o.items.forEach((i) => dropItem(i, o.x, o.z));
    S.remove(o.g);
    solids.splice(solids.indexOf(o), 1);
    conts.splice(conts.indexOf(o), 1);
    say(o.k.n + ' foi destruído');
  }
  makeGrid();
}
function updateZ(dt, night) {
  for (let i = zombies.length - 1; i >= 0; i--) {
    const q = zombies[i],
      g = q.m.g;
    if (q.dead) {
      q.dead += dt;
      q.m.body.rotation.x = -Math.min(1.55, q.dead * 5);
      q.m.body.position.y = 0.12 * Math.min(1, q.dead * 3);
      if (q.dead > 25) {
        S.remove(g);
        zombies.splice(i, 1);
      }
      continue;
    }
    if (q.down > 0) {
      q.down -= dt;
      const up = q.down < 0.5 ? Math.max(0, q.down / 0.5) : 1;
      q.m.body.rotation.x = -1.5 * up;
      q.m.body.position.y = 0.14 * up;
      continue;
    }
    q.m.body.rotation.x = 0;
    q.m.body.position.y = 0;
    if (grab && grab.list.includes(q)) {
      g.rotation.y = Math.atan2(P.x - q.x, P.z - q.z);
      q.m.body.rotation.x = 0.25 + Math.sin(performance.now() / 60) * 0.08;
      continue;
    }
    const d = Math.hypot(P.x - q.x, P.z - q.z);
    q.cd -= dt;
    q.stun -= dt;
    q.think -= dt;
    const view = (night ? 8 : 13) * (P.sneak ? 0.5 : 1),
      front =
        ((P.x - q.x) * Math.sin(g.rotation.y) + (P.z - q.z) * Math.cos(g.rotation.y)) / (d || 1);
    if (q.think <= 0) {
      q.think = rnd(0.5, 0.9);
      if ((d < 1.8 && sees(q, P)) || (d < view && (front > 0.2 || q.aware) && sees(q, P))) {
        if (!q.aware) {
          snd(70 + rnd(0, 30), 0.6, 'sawtooth', 0.06);
        }
        q.aware = true;
        q.goal = { x: P.x, z: P.z };
      } else q.aware = false;
      if (!q.goal && Math.random() < 0.15)
        q.goal = {
          x: clamp(q.x + rnd(-5, 5), 1 - N, N - 1),
          z: clamp(q.z + rnd(-5, 5), 1 - N, N - 1),
        };
      q.path = q.goal && d < 60 ? path(q.x, q.z, q.goal.x, q.goal.z) : [];
      if (q.goal && !q.path.length && Math.hypot(q.goal.x - q.x, q.goal.z - q.z) < 1) q.goal = null;
    }
    let tx = null,
      tz = null,
      sp = q.aware ? 2.05 : 0.65;
    if (night) sp *= 1.2;
    if (d < 1 && sees(q, P)) {
      g.rotation.y = Math.atan2(P.x - q.x, P.z - q.z);
      if (q.cd <= 0 && q.stun <= 0) grabBy(q);
    } else if (q.aware && d < 3 && sees(q, P) && !grid[cell(q.z) * G + cell(q.x)]) {
      tx = P.x;
      tz = P.z;
    } else if (q.path.length) {
      [tx, tz] = q.path[0];
      const o = grid[cell(tz) * G + cell(tx)];
      if (o && breakable(o) && Math.hypot(tx - q.x, tz - q.z) < 1.3) {
        g.rotation.y = Math.atan2(tx - q.x, tz - q.z);
        tx = null;
        if (q.cd <= 0 && q.goal) {
          q.cd = 1.2;
          breakHit(o, 11);
          q.path = path(q.x, q.z, q.goal.x, q.goal.z);
        }
      } else if (Math.hypot(tx - q.x, tz - q.z) < 0.15) {
        q.path.shift();
        tx = null;
      }
    } else q.goal = null;
    if (tx !== null && q.stun <= 0) {
      const a = Math.atan2(tx - q.x, tz - q.z);
      g.rotation.y = a;
      collide(q, 0.22, Math.sin(a) * sp * dt, Math.cos(a) * sp * dt);
      q.ph += dt * sp * 5;
    }
    q.m.legs[0].p.rotation.x = Math.sin(q.ph) * 0.45;
    q.m.legs[1].p.rotation.x = -Math.sin(q.ph) * 0.45;
    q.m.body.rotation.z = Math.sin(q.ph * 0.5) * 0.08;
    g.position.set(q.x, 0, q.z);
  }
}
