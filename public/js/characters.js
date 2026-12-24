'use strict';
// Modelos do jogador e dos zumbis

function person(skin, shirt, pants, zomb) {
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  const limb = (x, y, w, h, c) => {
    const p = new THREE.Group();
    p.position.set(x, y, 0);
    body.add(p);
    const m = box(w, h, w, c, 0, -h / 2, 0, p);
    return { p, m };
  };
  const legs = [limb(-0.14, 0.75, 0.2, 0.75, pants), limb(0.14, 0.75, 0.2, 0.75, pants)];
  const torso = box(0.5, 0.68, 0.28, shirt, 0, 1.09, 0, body);
  box(0.32, 0.32, 0.3, skin, 0, 1.6, zomb ? 0.07 : 0, body);
  box(0.34, 0.1, 0.32, zomb ? 0x2b2d24 : 0x2a1d14, 0, 1.79, zomb ? 0.07 : 0, body);
  const arms = [
    limb(-0.34, 1.38, 0.13, 0.62, zomb ? skin : shirt),
    limb(0.34, 1.38, 0.13, 0.62, zomb ? skin : shirt),
  ];
  if (zomb) {
    arms.forEach((a) => (a.p.rotation.x = -1.35));
    torso.rotation.x = 0.15;
  }
  S.add(g);
  return { g, body, torso, legs, arms };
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
  held = [],
  packMesh = null;
function refreshLook() {
  const t = P.wear.torso,
    l = P.wear.legs,
    b = P.wear.back;
  pm.torso.material = mat(t ? D[t.id].c : 0x6d7269);
  pm.arms.forEach((a) => (a.m.material = mat(t ? D[t.id].c : 0xb08468)));
  pm.legs.forEach((a) => (a.m.material = mat(l ? D[l.id].c : 0xb08468)));
  if (packMesh) {
    pm.body.remove(packMesh);
    packMesh = null;
  }
  if (b) {
    packMesh = new THREE.Group();
    const big = b.id == 'trilha';
    box(
      big ? 0.48 : 0.4,
      big ? 0.66 : 0.46,
      big ? 0.28 : 0.2,
      D[b.id].c,
      0,
      big ? 1.15 : 1.1,
      big ? -0.3 : -0.25,
      packMesh,
    );
    pm.body.add(packMesh);
  }
  held.forEach((m) => m.parent.remove(m));
  held = [];
  if (P.wear.sling) {
    const m = itemMesh(P.wear.sling.id);
    m.rotation.set(0, Math.PI / 2, 0);
    const g = new THREE.Group();
    g.add(m);
    g.position.set(0, 1.15, -0.42);
    g.rotation.z = 0.9;
    m.rotation.set(0, 0, 0);
    pm.body.add(g);
    held.push(g);
  }
  P.hands.forEach((it, i) => {
    if (!it) return;
    const m = itemMesh(it.id);
    m.position.set(0, -0.62, 0.1);
    if (it.id == 'tabua') {
      m.position.set(0, 1.0, 0.4);
      pm.body.add(m);
    } else {
      m.rotation.y = -Math.PI / 2;
      pm.arms[D[it.id].h == 2 ? 0 : i == 0 ? 0 : 1].p.add(m);
    }
    held.push(m);
  });
}
