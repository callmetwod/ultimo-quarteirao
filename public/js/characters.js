'use strict';
// Modelos do jogador, sobreviventes e zumbis (caixote detalhado)

const HIP = 0.8,
  LEG = 0.8,
  ARM = 0.66,
  TORSO = 0.62,
  WRIST = 0.9; // inclinação da arma em relação ao braço

function joint(p, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.userData.joint = true;
  p.add(g);
  return g;
}

/* look: skin, shirt, pants, boot, jacket, hair, brow, beard, cap, gloves, longHair,
   shorts, sandals (chinelo), tank (regata), stripes, sleeves (manga comprida), pack [cor, tamanho], zombie, ribs, torn, bare */
function person(o) {
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  g.scale.setScalar(0.93);
  const hips = joint(body, 0, HIP),
    spine = joint(hips, 0, 0.06),
    neck = joint(spine, 0, TORSO),
    head = joint(neck),
    L = LEG / 2,
    A = ARM / 2,
    top = o.jacket || o.shirt,
    boot = o.boot || 0x3b2c1f,
    dk = (c) => shade(c, 0.72),
    lt = (c) => shade(c, 1.22),
    b = (p, w, h, d, c, x, y, z) => box(w, h, d, c, x, y, z, p);

  const legs = [-1, 1].map((d) => {
    const th = joint(hips, d * 0.11),
      kn = joint(th, 0, -L);
    b(th, 0.19, L, 0.2, o.pants, 0, -L / 2, 0);
    b(th, 0.11, 0.1, 0.012, dk(o.pants), 0, -0.13, 0.104);
    b(th, 0.11, 0.018, 0.014, lt(o.pants), 0, -0.08, 0.106);
    b(kn, 0.185, L - 0.14, 0.195, o.shorts ? o.skin : o.pants, 0, -(L - 0.14) / 2, 0);
    if (o.shorts) b(kn, 0.198, 0.07, 0.208, o.pants, 0, -0.03, 0);
    else if (o.torn === d) {
      b(kn, 0.13, 0.1, 0.012, o.skin, 0, -0.07, 0.102);
      b(kn, 0.05, 0.04, 0.014, 0x5a1512, 0.02, -0.09, 0.103);
    } else b(kn, 0.13, 0.11, 0.012, dk(o.pants), 0, -0.02, 0.102);
    if (o.sandals) {
      const sole = o.zombie ? 0x3a4a52 : [0x2f5d7c, 0x17130f, 0x3d7a5a][Math.abs(o.skin) % 3];
      b(kn, 0.17, 0.09, 0.24, o.skin, 0, -L + 0.085, 0.025);
      b(kn, 0.19, 0.035, 0.28, sole, 0, -L + 0.0175, 0.028);
      b(kn, 0.182, 0.025, 0.035, sole, 0, -L + 0.13, 0.07);
      return { p: th, kn };
    }
    b(kn, 0.202, 0.13, 0.26, boot, 0, -L + 0.085, 0.025);
    b(kn, 0.215, 0.035, 0.285, 0x17130f, 0, -L + 0.0175, 0.028);
    b(kn, 0.205, 0.035, 0.21, lt(boot), 0, -L + 0.165, 0);
    for (const y of [0.075, 0.115]) b(kn, 0.09, 0.014, 0.012, 0x1b1612, 0, -L + y, 0.158);
    return { p: th, kn };
  });

  b(spine, 0.44, 0.66, 0.25, o.shirt, 0, 0.29, 0);
  b(spine, 0.452, 0.075, 0.262, 0x2a2019, 0, -0.02, 0);
  b(spine, 0.09, 0.06, 0.02, 0xb59a5a, 0, -0.02, 0.135);
  b(spine, 0.09, 0.11, 0.07, 0x4b3a27, 0.17, -0.06, 0.12);
  if (o.jacket) {
    for (const d of [-1, 1]) {
      b(spine, 0.15, 0.58, 0.28, o.jacket, d * 0.158, 0.33, 0);
      b(spine, 0.11, 0.11, 0.012, dk(o.jacket), d * 0.155, 0.2, 0.144);
      b(spine, 0.115, 0.025, 0.016, lt(o.jacket), d * 0.155, 0.26, 0.146);
      b(spine, 0.14, 0.07, 0.04, lt(o.jacket), d * 0.11, 0.59, 0.135).rotation.z = d * 0.45;
    }
    b(spine, 0.14, 0.58, 0.02, o.jacket, 0, 0.33, -0.132);
    for (let y = 0.1; y < 0.56; y += 0.11) b(spine, 0.02, 0.02, 0.012, 0x2a2019, 0, y, 0.129);
  } else {
    b(spine, 0.14, 0.05, 0.02, dk(o.shirt), 0, 0.6, 0.126);
    b(spine, 0.11, 0.1, 0.012, dk(o.shirt), -0.11, 0.38, 0.128);
  }
  if (o.stripes && !o.jacket)
    for (const y of [0.14, 0.3, 0.46]) b(spine, 0.446, 0.07, 0.256, o.stripes, 0, y, 0);
  if (o.tank) b(spine, 0.2, 0.09, 0.262, o.skin, 0, 0.58, 0);
  if (o.zombie) {
    b(spine, 0.14, 0.2, 0.012, 0x5a1512, 0.1, 0.42, 0.129);
    b(spine, 0.06, 0.09, 0.014, o.skin, 0.15, 0.1, 0.128);
    if (o.ribs) {
      b(spine, 0.16, 0.24, 0.008, 0x5a1512, -0.1, 0.27, 0.126);
      for (const y of [0.2, 0.27, 0.34]) b(spine, 0.13, 0.028, 0.012, 0xcfc6b0, -0.1, y, 0.13);
    }
  }
  let pack = null;
  if (o.pack) {
    const q = packModel(o.pack[0], spine);
    q.scale.setScalar(o.pack[1]);
    // com arma sem bandoleira presa ali, a mochila fica um pouco mais afastada das costas
    q.position.set(0, 0.34 - 0.29 * o.pack[1], -0.125 - 0.13 * o.pack[1] - (o.pack[2] || 0));
    q.rotation.y = Math.PI;
    for (const d of [-1, 1]) b(spine, 0.05, 0.52, 0.02, 0x2c241a, d * 0.14, 0.34, 0.15);
    q.userData.keep = !!o.zombie; // no zumbi ela sai das costas quando ele cai
    if (o.zombie) bake(q);
    pack = q;
  }

  b(neck, 0.12, 0.07, 0.12, o.skin, 0, 0.01, 0);
  b(head, 0.4, 0.4, 0.4, o.skin, 0, 0.23, 0);
  const lids = [],
    brows = [];
  for (const d of [-1, 1]) {
    if (o.zombie) {
      b(head, 0.1, 0.07, 0.01, 0x2a2f1c, d * 0.092, 0.25, 0.201);
      const eye = b(head, 0.06, 0.045, 0.012, 0xffe27a, d * 0.092, 0.25, 0.206);
      eye.material = EYE;
      eye.castShadow = false;
      eye.userData.keep = true;
    } else {
      b(head, 0.09, 0.06, 0.01, 0xf1ece0, d * 0.092, 0.25, 0.201);
      b(head, 0.045, 0.055, 0.012, 0x3a2a1c, d * 0.08, 0.25, 0.204);
      b(head, 0.018, 0.018, 0.014, 0xffffff, d * 0.072, 0.265, 0.205);
    }
    const brow = b(head, 0.12, 0.035, 0.035, o.brow || dk(o.skin), d * 0.092, 0.31, 0.2);
    if (o.zombie) brow.rotation.z = d * 0.35;
    else if (o.blink) {
      const lid = b(head, 0.096, 0.066, 0.016, o.skin, d * 0.092, 0.25, 0.207);
      lid.visible = false;
      lid.userData.keep = true;
      lids.push(lid);
      brow.userData = { keep: true, d };
      brows.push(brow);
    }
    b(head, 0.04, 0.09, 0.07, dk(o.skin), d * 0.21, 0.22, 0);
  }
  b(head, 0.065, 0.09, 0.045, shade(o.skin, 0.9), 0, 0.18, 0.215);
  if (o.zombie) {
    b(head, 0.17, 0.09, 0.012, 0x2c0e0b, 0.01, 0.085, 0.201);
    for (const [x, y] of [
      [-0.05, 0.118],
      [0.01, 0.118],
      [0.045, 0.055],
    ])
      b(head, 0.025, 0.028, 0.014, 0xd8d0b0, x, y, 0.204);
    b(head, 0.04, 0.09, 0.014, 0x5a1512, 0.08, 0.04, 0.203);
  } else b(head, 0.11, 0.022, 0.012, 0x5a3328, 0, 0.095, 0.201);
  if (o.beard) {
    b(head, 0.415, 0.09, 0.415, o.beard, 0, 0.05, 0);
    for (const d of [-1, 1]) b(head, 0.06, 0.1, 0.415, o.beard, d * 0.18, 0.13, 0);
    b(head, 0.15, 0.03, 0.015, o.beard, 0, 0.12, 0.21);
  }
  const hair = o.cap || o.hair;
  if (hair) {
    b(head, 0.435, 0.09, 0.435, hair, 0, 0.45, 0);
    b(head, 0.435, 0.3, 0.09, hair, 0, 0.29, -0.18);
    for (const d of [-1, 1]) b(head, 0.05, 0.14, 0.28, hair, d * 0.205, 0.37, -0.06);
    if (!o.cap)
      for (const [x, w, y] of [
        [-0.14, 0.14, 0.37],
        [0, 0.12, 0.395],
        [0.13, 0.15, 0.385],
      ])
        b(head, w, 0.09, 0.06, hair, x, y + 0.01, 0.195);
  }
  if (o.longHair) {
    b(head, 0.445, 0.34, 0.12, o.hair, 0, 0.1, -0.19);
    for (const d of [-1, 1]) b(head, 0.06, 0.36, 0.14, o.hair, d * 0.215, 0.2, -0.06);
  }
  if (o.cap) {
    b(head, 0.34, 0.04, 0.36, hair, 0, 0.51, 0);
    b(head, 0.3, 0.03, 0.15, dk(hair), 0, 0.415, 0.28);
  }

  const arms = [-1, 1].map((d) => {
    const sh = joint(spine, d * 0.31, TORSO * 0.86),
      el = joint(sh, 0, -A),
      hd = joint(el, 0, -A + 0.05),
      bare = o.bare === d,
      sleeve = o.sleeves && !bare ? top : o.skin;
    b(sh, 0.155, A, 0.175, o.tank ? o.skin : bare ? o.shirt : top, 0, -A / 2 + 0.04, 0);
    if (!o.tank) b(sh, 0.17, 0.05, 0.19, dk(top), 0, 0.06, 0);
    b(el, 0.148, A, 0.168, sleeve, 0, -A / 2, 0);
    if (bare) {
      b(el, 0.03, 0.14, 0.012, 0x5a1512, 0, -0.13, 0.087);
      b(el, 0.02, 0.07, 0.016, 0xd8d0b0, 0, -0.12, 0.088);
    } else if (o.sleeves) b(el, 0.162, 0.05, 0.182, dk(top), 0, -A + 0.08, 0);
    if (o.bandage && d == 1) {
      // faixa no antebraço, com a mancha aparecendo
      b(el, 0.166, 0.17, 0.186, 0xe6dfcc, 0, -0.12, 0);
      b(el, 0.07, 0.07, 0.19, 0x7a2018, 0, -0.12, 0);
    }
    const c = o.gloves || o.skin;
    b(hd, 0.135, 0.12, 0.155, c, 0, -0.035, 0);
    b(hd, 0.045, 0.065, 0.05, shade(c, 0.88), -d * 0.07, -0.025, 0.075);
    for (const x of [-0.03, 0.015]) b(hd, 0.008, 0.05, 0.158, shade(c, 0.75), x, -0.07, 0);
    return { p: sh, el, hd };
  });

  for (const p of [hips, spine, neck, head]) bake(p);
  for (const l of legs) {
    bake(l.p);
    bake(l.kn);
  }
  for (const a of arms) {
    bake(a.p);
    bake(a.el);
    bake(a.hd);
  }
  S.add(g);
  return { g, body, spine, neck, head, legs, arms, lids, brows, hips, pack };
}
const EYE = new THREE.MeshBasicMaterial({ color: 0xffe27a });

function dispose(m) {
  S.remove(m.g);
  m.g.traverse((o) => o.isMesh && o.geometry.dispose());
}

/* coloca um item na mão direita do boneco */
function putInHand(arm, id) {
  const g = new THREE.Group();
  if (TOOLS[id]) {
    TOOLS[id](g);
    if (D[id].gun) {
      g.rotation.x = Math.PI / 2;
      g.position.set(0, -0.05, 0);
    } else {
      g.rotation.x = WRIST;
      g.position.set(0, -0.04, 0.01);
    }
    bake(g);
  } else {
    g.add(itemMesh(id));
    g.position.set(0, -0.12, 0.05);
  }
  arm.hd.add(g);
  return g;
}

/* pose dos braços e pernas: ombro, cotovelo e inclinação da arma no mundo do braço */
function setArm(a, sh, el, tilt) {
  a.p.rotation.x = sh;
  a.el.rotation.x = el;
  a.hd.rotation.x = tilt === undefined ? 0 : tilt - sh - el - WRIST;
}
/* andar sem patinar: enquanto o pé está no chão ele recua exatamente na velocidade do corpo,
   e no resto do passo levanta e volta pra frente. A perna dobra por cinemática inversa */
const PERSON_SCALE = 0.93;
const mix = (a, b, t) => a + (b - a) * t;
function stride(v) {
  if (v > 3.2) return { len: 2.5, duty: 0.32, lift: 0.24, hip: 0.72 };
  // devagar (agachado) é passinho; andando normal a passada abre e a cadência cai
  const t = clamp((v - 1.5) / 0.9, 0, 1);
  return {
    len: mix(1.1, 1.75, t),
    duty: mix(0.6, 0.48, t),
    lift: mix(0.13, 0.11, t),
    hip: mix(0.765, 0.725, t),
  };
}
// quanto a fase do passo anda pra cada metro percorrido
const stepPhase = (v, dist) => (dist * Math.PI * 2) / (stride(v).len * PERSON_SCALE);
/* k: 0 parado, 1 andando. fwd/side: direção do movimento em relação ao corpo */
function gait(m, phase, { v, k, fwd = 1, side = 0, low = 0 }) {
  const s = stride(v),
    A = Math.min(0.4, (s.len * s.duty) / 2) * (low > 0.05 ? 0.85 : 1),
    bob = Math.cos(phase * 2) * (v > 3.2 ? -0.035 : 0.022),
    hip = HIP - low - k * (HIP - s.hip + bob);
  m.hips.position.y = hip;
  m.legs.forEach((l, i) => {
    const t = (((phase / (Math.PI * 2) + i * 0.5) % 1) + 1) % 1;
    let off, lift;
    if (t < s.duty) {
      off = A - (t / s.duty) * 2 * A;
      lift = 0;
    } else {
      const u = (t - s.duty) / (1 - s.duty);
      off = -A + 2 * A * u * u * (3 - 2 * u);
      lift = Math.sin(u * Math.PI) * s.lift;
    }
    off *= k;
    lift *= k;
    const x = off * fwd,
      y = hip - lift,
      r = Math.min(0.7995, Math.max(0.3, Math.hypot(x, y))),
      knee = 2 * Math.acos(r / LEG);
    l.p.rotation.x = -Math.atan2(x, y) - knee / 2;
    l.p.rotation.z = Math.atan2(off * side, y);
    l.kn.rotation.x = knee;
  });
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
let pm = null,
  grab = null,
  openedAt = 0;
/* monta o jogador de novo com o que ele está vestindo e segurando */
/* item comum: o fundo apoiado na palma, e reduzido se for grande */
function carryLevel(g) {
  const m = g.children[0];
  g.remove(m);
  // medido solto, antes de voltar pra mão
  const b = new THREE.Box3().setFromObject(m),
    mid = b.getCenter(new THREE.Vector3()),
    size = b.getSize(new THREE.Vector3()),
    k = Math.min(1, 0.34 / Math.max(size.x, size.y, size.z));
  m.scale.multiplyScalar(k);
  m.position.set(-mid.x * k, -b.min.y * k, -mid.z * k);
  g.add(m);
  g.position.set(0, -0.06, 0.02);
  return g;
}
/* a arma guardada, pendurada no corpo */
function carriedModel(id) {
  const g = new THREE.Group(),
    tool = new THREE.Group();
  if (TOOLS[id]) {
    TOOLS[id](tool);
    bake(tool);
  } else tool.add(itemMesh(id));
  g.add(tool);
  return g;
}
/* o rosto e a roupa de quem você joga (o seu antigo eu, zumbi, usa os mesmos) */
function playerLook({ torso, legs, hands }) {
  return {
    skin: 0xb98463,
    shirt: torso == 'moletom' ? D.moletom.c : 0x66705c,
    jacket: torso == 'jaqueta' ? 0x6b432c : null,
    pants: legs ? D[legs].c : 0xb98463,
    hair: 0x3b2618,
    brow: 0x2a1b10,
    beard: 0x3b2618,
    gloves: hands ? D[hands].c : null,
    sleeves: !!torso,
  };
}
const packSize = (id) => (id == 'trilha' ? 1.1 : 0.85);
function refreshLook() {
  // sem mochila e sem bandoleira a arma não fica nas costas
  const loose = P.wear.sling;
  if (loose && !canSling(loose)) {
    P.wear.sling = null;
    if (!toHands(loose)) dropItem(loose, P.x, P.z);
    say(D[loose.id].n + ' saiu das costas junto com a mochila');
  }
  const t = P.wear.torso,
    l = P.wear.legs,
    b = P.wear.back,
    old = pm;
  const slung = P.wear.sling && D[P.wear.sling.id],
    wedged = !!(b && slung && !slung.strap);
  pm = person({
    ...playerLook({ torso: t && t.id, legs: l && l.id, hands: P.wear.hands && P.wear.hands.id }),
    pack: b ? [D[b.id].c, packSize(b.id), wedged ? 0.08 : 0] : null,
    blink: true,
  });
  if (old) {
    pm.g.position.copy(old.g.position);
    pm.g.rotation.copy(old.g.rotation);
    pm.g.visible = old.g.visible;
    dispose(old);
  }
  if (P.wear.sling) {
    const id = P.wear.sling.id,
      g = carriedModel(id),
      tool = g.children[0];
    if (D[id].gun) tool.rotation.x = -Math.PI / 2;
    else tool.position.y = -0.2;
    // entre a mochila e as costas, ou por cima da mochila quando tem bandoleira
    g.position.set(0, 0.34, wedged ? -0.175 : b ? -0.45 : -0.17);
    g.rotation.z = 0.8;
    pm.spine.add(g);
    if (D[id].strap) box(0.055, 0.82, 0.015, 0x3a2b1c, 0, 0.3, 0.148, pm.spine).rotation.z = 0.8;
  }
  if (P.wear.holster) {
    const id = P.wear.holster.id,
      gun = !!D[id].gun,
      g = carriedModel(id);
    g.children[0].rotation.x = gun ? Math.PI / 2 : Math.PI;
    g.position.set(gun ? -0.255 : 0.255, gun ? -0.01 : 0.03, 0.02);
    pm.hips.add(g);
    box(0.05, gun ? 0.16 : 0.12, 0.11, 0x2c241a, gun ? -0.235 : 0.235, -0.07, 0.02, pm.hips);
  }
  pm.level = [];
  P.hands.forEach((it, i) => {
    if (!it) return;
    if (it.id == 'tabua') {
      const m = itemMesh(it.id);
      m.position.set(0, 1.0, 0.4);
      pm.body.add(m);
    } else {
      const g = putInHand(pm.arms[D[it.id].h == 2 || i == 0 ? 0 : 1], it.id);
      if (D[it.id].gun) pm.gun = g;
      else if (!TOOLS[it.id]) pm.level.push(carryLevel(g));
    }
  });
}
