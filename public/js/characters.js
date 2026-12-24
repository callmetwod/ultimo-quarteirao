'use strict';
// Personagens animados: jogador, zumbis e sobreviventes

const tmpQ = new THREE.Quaternion(),
  tmpQ2 = new THREE.Quaternion(),
  tmpP = new THREE.Quaternion(),
  tmpV = new THREE.Vector3(),
  AXIS_X = new THREE.Vector3(1, 0, 0);
const isLeg = (n) => /Leg|Foot|Hips/.test(n);
const tints = {};

// zumbi: pele esverdeada e roupa encardida (uma geometria por modelo, dividida entre todos)
function zombieGeometry(name, source) {
  if (tints[name]) return tints[name];
  const g = source.clone(),
    col = g.attributes.color,
    tag = source.userData.tag;
  for (let i = 0; i < col.count; i++) {
    const r = col.getX(i),
      v = col.getY(i),
      b = col.getZ(i);
    if (tag[i] == 3) col.setXYZ(i, r * 0.6, v * 0.78, b * 0.66);
    else {
      const grey = (r + v + b) / 3;
      // manchas de sangue e sujeira
      const stain = Math.sin(i * 0.37) > 0.93 ? 0.45 : 0.68;
      col.setXYZ(
        i,
        (r * 0.6 + grey * 0.4) * (stain < 0.5 ? 0.6 : stain),
        (v * 0.6 + grey * 0.4) * stain,
        (b * 0.6 + grey * 0.4) * stain,
      );
    }
  }
  return (tints[name] = g);
}

function person(look, zomb) {
  const g = new THREE.Group(),
    body = new THREE.Group(),
    model = THREE.SkeletonUtils.clone(CHARS[look]);
  g.add(body);
  body.add(model);
  model.scale.setScalar(0.95);
  const bones = ANIMS.bones.map((n) => model.getObjectByName(n));
  const m = { g, body, model, bones, held: [], hipScale: 1 };
  m.mesh = model.getObjectByName('corpo');
  m.pack = model.getObjectByName('mochila');
  m.mesh.castShadow = true;
  m.mesh.frustumCulled = false;
  if (m.pack) {
    m.pack.visible = false;
    m.pack.frustumCulled = false;
    m.pack.castShadow = true;
  }
  if (zomb) m.mesh.geometry = zombieGeometry(look, m.mesh.geometry);
  m.hips = model.getObjectByName('Hips');
  // altura do quadril em relação ao modelo em que as animações foram convertidas
  m.hipScale = m.hips.position.y / ANIMS.clips.idle.hip[1];
  S.add(g);
  pose(m, 'idle', 0, 1);
  return m;
}

/* aplica um quadro da animação, misturando com a pose atual (k = 1 troca na hora) */
function pose(m, name, time, k, part, once) {
  const c = ANIMS.clips[name],
    nb = ANIMS.bones.length;
  let t = once ? clamp(time / c.d, 0, 1) : (((time / c.d) % 1) + 1) % 1;
  t *= c.n - 1;
  const f0 = Math.floor(t),
    f1 = Math.min(c.n - 1, f0 + 1),
    u = t - f0;
  for (let i = 0; i < nb; i++) {
    const bone = m.bones[i];
    if (!bone) continue;
    if (part && (part == 'legs') != isLeg(ANIMS.bones[i])) continue;
    tmpQ.fromArray(c.rot, (f0 * nb + i) * 4).normalize();
    tmpQ2.fromArray(c.rot, (f1 * nb + i) * 4).normalize();
    tmpQ.slerp(tmpQ2, u);
    bone.quaternion.slerp(tmpQ, k);
  }
  if (part != 'arms') {
    const h = c.hip,
      s = m.hipScale;
    tmpV.set(
      (h[f0 * 3] + (h[f1 * 3] - h[f0 * 3]) * u) * s,
      (h[f0 * 3 + 1] + (h[f1 * 3 + 1] - h[f0 * 3 + 1]) * u) * s,
      (h[f0 * 3 + 2] + (h[f1 * 3 + 2] - h[f0 * 3 + 2]) * u) * s,
    );
    m.hips.position.lerp(tmpV, k);
  }
}

/* dobra um osso pra frente (negativo) ou pra trás em relação ao corpo, por cima da animação */
function bend(m, name, angle) {
  const b = m.model.getObjectByName(name);
  if (!b) return;
  m.g.updateMatrixWorld();
  b.parent.getWorldQuaternion(tmpP).invert();
  tmpV.copy(AXIS_X).applyQuaternion(m.g.quaternion).applyQuaternion(tmpP);
  b.quaternion.premultiply(tmpQ.setFromAxisAngle(tmpV, angle));
}
function reach(m, angle) {
  bend(m, 'UpperArmL', angle);
  bend(m, 'UpperArmR', angle);
}

/* objetos na mão seguem a posição do osso, sempre apontando pra frente */
function carryHeld(m) {
  if (!m.held.length) return;
  m.g.updateMatrixWorld(true);
  for (const h of m.held) {
    m.model.getObjectByName(h.bone).getWorldPosition(tmpV);
    m.body.worldToLocal(tmpV);
    h.obj.position.copy(tmpV);
    h.obj.position.y -= 0.04;
    h.obj.position.z += 0.08;
  }
}
function holdItem(m, id, bone) {
  const obj = itemMesh(id);
  obj.rotation.y = -Math.PI / 2;
  m.body.add(obj);
  const h = { obj, bone };
  m.held.push(h);
  return h;
}
function dropHeld(m) {
  m.held.forEach((h) => m.body.remove(h.obj));
  m.held = [];
}

const P = {
  x: -8,
  z: -3,
  yaw: 0,
  hp: 100,
  food: 80,
  water: 80,
  hands: [null, null],
  wear: { legs: mk('jeans'), torso: null, hands: null, back: null, sling: null },
  cd: 0,
  swing: 0,
  run: false,
  sneak: false,
  drag: null,
  kills: 0,
  st: 100,
  inf: 0,
  bleed: false,
};
let pm,
  grab = null,
  openedAt = 0,
  slung = null;

// pinta camisa e calça do jogador com a cor da roupa vestida
function dress(m, torso, legs) {
  if (!m.original) {
    m.original = m.mesh.geometry;
    m.mesh.geometry = m.original.clone();
  }
  const col = m.mesh.geometry.attributes.color,
    base = m.original.attributes.color,
    tag = m.original.userData.tag,
    shirt = new THREE.Color(torso ? D[torso.id].c : 0x6d7269),
    pants = new THREE.Color(legs ? D[legs.id].c : 0xb08468);
  for (let i = 0; i < col.count; i++) {
    const c = tag[i] == 1 ? shirt : tag[i] == 2 ? pants : null;
    if (c) col.setXYZ(i, c.r, c.g, c.b);
    else col.setXYZ(i, base.getX(i), base.getY(i), base.getZ(i));
  }
  col.needsUpdate = true;
}

function refreshLook() {
  dress(pm, P.wear.torso, P.wear.legs);
  if (pm.pack) pm.pack.visible = !!P.wear.back;
  dropHeld(pm);
  if (slung) pm.body.remove(slung);
  slung = null;
  if (P.wear.sling) {
    slung = new THREE.Group();
    slung.add(itemMesh(P.wear.sling.id));
    slung.position.set(0, 1.15, P.wear.back ? -0.42 : -0.24);
    slung.rotation.z = 0.9;
    pm.body.add(slung);
  }
  P.hands.forEach((it, i) => {
    if (!it) return;
    if (it.id == 'tabua') {
      const h = holdItem(pm, it.id, 'Torso');
      h.obj.rotation.y = 0;
    } else holdItem(pm, it.id, D[it.id].h == 2 || i == 0 ? 'HandR' : 'HandL');
  });
  carryHeld(pm);
}

/* postura do jogador a cada quadro */
function animatePlayer(dt) {
  const k = Math.min(1, dt * 14),
    moving = walk > 0,
    dist = walk / 3.4,
    now = performance.now() / 1000,
    gun = gunInHands(),
    gait = moving ? P.gait || 'walk' : 'idle',
    at = moving ? dist / (gait == 'run' ? 2.6 : 1.45) : now;
  pose(pm, gait, at, k);
  if (grab || P.shove > 0) {
    pose(pm, 'idle', now, k, 'arms');
    reach(pm, -1.35);
  } else if (P.swing > 0) {
    const armed = P.hands.some((i) => i && D[i.id].dmg);
    pose(pm, armed ? 'swing' : 'punch', (0.3 - P.swing) * (armed ? 3 : 2), 0.8, 'arms', true);
  } else if (gun) {
    pose(pm, 'aim', now, k, 'arms');
    if (reloading) reach(pm, 0.7);
  } else if ((P.hands[0] && P.hands[0].id == 'tabua') || P.drag) reach(pm, -1.2);
  else if (P.hands[0]) bend(pm, 'UpperArmR', -0.3);
  pm.body.position.y = 0;
  if (P.sneak) {
    pm.body.position.y = -0.2;
    for (const side of ['L', 'R']) {
      bend(pm, 'UpperLeg' + side, -0.8);
      bend(pm, 'LowerLeg' + side, 1.3);
      bend(pm, 'Foot' + side, -0.5);
    }
    bend(pm, 'Torso', 0.3);
  }
  carryHeld(pm);
}
