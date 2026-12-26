'use strict';
// Comportamento dos zumbis

// os zumbis vivem em volta de você: o mapa é grande demais pra simular todos
const NEAR = 44;
function freeSpot(min) {
  const at = (v) => Math.round(rnd(Math.max(2 - N, v - NEAR), Math.min(N - 2, v + NEAR)));
  let x,
    z,
    t = 0;
  do {
    x = at(P.x);
    z = at(P.z);
    t++;
  } while (
    t < 60 &&
    (Math.hypot(x - P.x, z - P.z) < min ||
      grid[cell(z) * G + cell(x)] ||
      indoor(x, z) ||
      (P.base !== null && Math.hypot(x - baseCenter().x, z - baseCenter().z) < 15))
  );
  return [x, z];
}
// quem ficou muito pra trás e não está atrás de você reaparece mais perto, já fora da vista
function relocateFar() {
  for (const q of zombies) {
    if (q.dead || q.aware || q.heard || q.horde || q.ghost || Math.hypot(q.x - P.x, q.z - P.z) < 58)
      continue;
    const [x, z] = freeSpot(36);
    Object.assign(q, { x, z, path: [] });
    q.m.g.position.set(x, 0, z);
  }
}
function spawnZ(chase, shirt) {
  const [x, z] = freeSpot(14);
  const side = () => pick([-1, 1, 0]),
    bare = side(),
    m = person({
      zombie: true,
      skin: pick([0x879271, 0x7c8a6c, 0x8f9480]),
      shirt: shirt || pick([0x4c4650, 0x5c4c3c, 0x39453f, 0x6a3a34, 0x55584f]),
      pants: pick([0x2b2f38, 0x3a3428, 0x33404a]),
      shorts: Math.random() < 0.3,
      sandals: Math.random() < 0.2,
      tank: Math.random() < 0.12,
      stripes: Math.random() < 0.18 ? 0x8a867a : null,
      hair: pick([0x34301f, 0x2b2118, 0x4a4438, null]),
      sleeves: Math.random() < 0.6,
      ribs: Math.random() < 0.35,
      torn: side(),
      bare,
    });
  zombies.push({
    shirt, // só quem tem roupa própria (ex.: Dona Cida)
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
    t: rnd(0, 9),
    v: 0,
    pace: rnd(0.78, 1.18),
    rage: 0,
    wait: 0,
    heard: false,
    banging: false,
    aware: false,
  });
}
const indoor = (x, z) => houseAt(x, z) >= 0;
// Barulho contínuo (várias tábuas, arrastar móvel) é o único que faz zumbi atacar sem ver ninguém
let clock = 0,
  dinTotal = 0,
  dinLast = -99;
function din(amount) {
  if (clock - dinLast > 9) dinTotal = 0;
  dinTotal += amount;
  dinLast = clock;
}
const siege = () => dinTotal >= 3 && clock - dinLast < 3.5;
const canBreak = (q) => q.rage > 0 || q.horde || (q.heard && siege());
function wanderAway(q) {
  for (let i = 0; i < 30; i++) {
    const x = Math.round(rnd(1 - N, N - 1)),
      z = Math.round(rnd(1 - N, N - 1));
    if (Math.hypot(x - q.x, z - q.z) > 8 && !indoor(x, z) && !grid[cell(z) * G + cell(x)])
      return { x, z };
  }
  return null;
}
function noise(r, x, z) {
  if (raining) r *= 0.7;
  for (const q of zombies)
    if (!q.dead && Math.hypot(q.x - (x ?? P.x), q.z - (z ?? P.z)) < r) {
      q.goal = { x: x ?? P.x, z: z ?? P.z };
      q.think = Math.min(q.think, 0.2);
      q.heard = true;
      q.wait = 0;
    }
}
function breakOpening(o) {
  o.broken = true;
  if (o.curtain) dropCurtain(o);
  if (o.glass) o.glass.visible = false;
  if (o.type == 'window' && !o.cracked) {
    o.cracked = true;
    shards(o);
  }
}
function breakHit(o, dmg) {
  o.hp -= dmg;
  snd('bang', near(o, 22));
  if (o.hp > 0) return;
  if (o.type) {
    if (o.planks) {
      o.planks--;
      o.g.remove(o.plankM.pop());
      o.hp = o.planks ? 60 : o.type == 'door' ? 40 : 20;
      snd('wood', near(o, 30));
      say('Uma tábua quebrou!');
    } else {
      breakOpening(o);
      snd(o.type == 'door' ? 'wood' : 'crack', near(o, 30));
      say(o.type == 'door' ? 'Arrombaram uma porta!' : 'Quebraram uma janela!');
    }
  } else if (o.build) {
    removeBuild(o, 1);
    snd('wood', near(o, 30));
    say(o.k.n + ' foi derrubada');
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
  separate(
    zombies.filter((q) => !(grab && grab.list.includes(q))),
    dt,
  );
  for (let i = zombies.length - 1; i >= 0; i--) {
    const q = zombies[i],
      g = q.m.g;
    if (q.dead) {
      q.dead += dt;
      q.m.body.rotation.x = -Math.min(1.55, q.dead * 5);
      q.m.body.position.y = 0.12 * Math.min(1, q.dead * 3);
      if (q.dead > 25) {
        dispose(q.m);
        zombies.splice(i, 1);
      }
      continue;
    }
    if (q.down > 0) {
      q.down -= dt;
      const up = q.down < 0.5 ? Math.max(0, q.down / 0.5) : 1;
      q.m.body.rotation.x = -1.5 * up;
      q.m.body.position.y = 0.14 * up;
      poseZ(q, dt);
      continue;
    }
    q.m.body.rotation.x = 0;
    q.m.body.position.y = 0;
    if (grab && grab.list.includes(q)) {
      g.rotation.y = Math.atan2(P.x - q.x, P.z - q.z);
      q.m.body.rotation.x = 0.12 + Math.sin(performance.now() / 60) * 0.08;
      poseZ(q, dt);
      continue;
    }
    const d = Math.hypot(P.x - q.x, P.z - q.z);
    if (Math.random() < dt * 0.03) snd('zombie', near(q, 12) * 0.5);
    q.cd -= dt;
    q.stun -= dt;
    q.think -= dt;
    q.rage -= dt;
    // o barulho parou: fica parado um pouco e depois vai embora
    if (q.banging && !canBreak(q)) {
      q.banging = q.heard = false;
      q.path = [];
      q.goal = null;
      q.wait = 3;
    }
    if (q.wait > 0) {
      q.wait -= dt;
      if (q.wait <= 0) q.goal = wanderAway(q);
    }
    // casa com luz acesa é vista de longe mesmo à noite
    const view =
        (night && !(gen.on && houseAt(P.x, P.z) === 0) ? 8 : 13) *
        (raining ? 0.75 : 1) *
        (P.sneak ? 0.5 : 1),
      front =
        ((P.x - q.x) * Math.sin(g.rotation.y) + (P.z - q.z) * Math.cos(g.rotation.y)) / (d || 1);
    if (q.think <= 0) {
      q.think = d > 30 ? rnd(1.8, 2.6) : rnd(0.5, 0.9); // longe pensa menos
      if ((d < 1.8 && sees(q, P)) || (d < view && (front > 0.2 || q.aware) && sees(q, P))) {
        if (!q.aware) {
          snd('zombie', near(q));
        }
        q.aware = true;
        q.rage = 5;
        q.wait = 0;
        q.goal = { x: P.x, z: P.z };
      } else q.aware = false;
      if (!q.goal && q.wait <= 0 && Math.random() < 0.15)
        q.goal = {
          x: clamp(q.x + rnd(-5, 5), 1 - N, N - 1),
          z: clamp(q.z + rnd(-5, 5), 1 - N, N - 1),
        };
      q.path = q.goal && d < 45 ? path(q.x, q.z, q.goal.x, q.goal.z, canBreak(q)) : [];
      shortcut(q);
      // chegou o mais perto que dava: desiste
      if (q.goal && !q.path.length) q.goal = null;
    }
    let tx = null,
      tz = null,
      sp = q.aware ? 2.05 : q.horde ? 1.5 : q.heard && siege() ? 1.3 : 0.65;
    if (night) sp *= 1.2;
    if (d < 1 && sees(q, P)) {
      g.rotation.y = Math.atan2(P.x - q.x, P.z - q.z);
      if (q.cd <= 0 && q.stun <= 0) grabBy(q);
    } else if (
      q.aware &&
      d < 3 &&
      sees(q, P) &&
      !grid[cell(q.z) * G + cell(q.x)] &&
      clearLine(q.x, q.z, P.x, P.z)
    ) {
      tx = P.x;
      tz = P.z;
    } else if (q.path.length) {
      [tx, tz] = q.path[0];
      const o = grid[cell(tz) * G + cell(tx)];
      if (o && breakable(o) && Math.hypot(tx - q.x, tz - q.z) < 1.3) {
        g.rotation.y = Math.atan2(tx - q.x, tz - q.z);
        tx = null;
        if (!canBreak(q)) q.path = [];
        else if (q.cd <= 0 && q.goal) {
          q.banging = true;
          q.cd = 1.2;
          breakHit(o, 11);
          if (o.build == 'spikes' && (q.hp -= 9) <= 0) kill(q);
          q.path = path(q.x, q.z, q.goal.x, q.goal.z, true);
        }
      } else if (Math.hypot(tx - q.x, tz - q.z) < 0.3) {
        q.path.shift();
        shortcut(q);
        [tx, tz] = q.path[0] || [null, null];
      }
    }
    if (tx !== null && q.stun <= 0) {
      // cada um no seu passo, cambaleando quando não está atrás de ninguém
      const sway = Math.sin(q.t * 0.9 + q.pace * 20) * (q.aware ? 0.12 : 0.4);
      steer(q, g, Math.atan2(tx - q.x, tz - q.z) + sway, sp * q.pace, dt, q.aware ? 5 : 2.5);
    } else q.v = 0;
    g.position.set(q.x, 0, q.z);
    // longe, dentro da neblina: nem desenha
    g.visible = d < 46;
    if (g.visible) poseZ(q, dt);
  }
}
/* manca, braços esticados, cabeça torta; investe quando bate ou agarra */
function poseZ(q, dt) {
  q.t += dt;
  const m = q.m,
    held = grab && grab.list.includes(q),
    bang = q.banging && q.cd > 0.75 ? (q.cd - 0.75) / 0.45 : 0,
    s = Math.sin(q.ph),
    flinch = q.stun > 0 ? Math.min(1, q.stun * 2) : 0;
  const amp = q.down > 0 ? 0 : Math.min(0.6, q.v * 0.42);
  gait(m, q.ph, { v: q.v, k: q.down > 0 ? 0 : Math.min(1, q.v * 2.5), low: 0.015 });
  m.legs[1].p.rotation.x *= 0.8; // perna ruim
  m.spine.rotation.set(
    0.2 + amp * 0.15 - flinch * 0.6 + bang * 0.2,
    s * amp * 0.2,
    Math.sin(q.ph * 0.5) * 0.14 * amp + Math.sin(q.t * 1.1) * 0.03,
  );
  m.neck.rotation.set(-0.12 - flinch * 0.4, 0, 0.22 + Math.sin(q.t * 1.7) * 0.08);
  m.arms.forEach((a, i) => {
    let sh = (i ? -0.9 : -1.2) + Math.sin(q.t * 2 + i * 2) * 0.12 + flinch * 0.5;
    if (held) sh = -1.55 + Math.sin(q.t * 18 + i * 3) * 0.2;
    else if (bang) sh = -2.3 + (1 - bang) * 1.3;
    else if (!q.aware && !q.heard) sh = sh * 0.35 + s * (i ? 0.15 : -0.15);
    setArm(a, sh, i ? -0.5 : -0.3);
    a.p.rotation.z = (i ? 1 : -1) * 0.12;
  });
}
