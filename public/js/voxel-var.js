'use strict';
// A "pegada sombria": corpo magro e comprido, cabeça pequena, olho afundado, rosto com relevo.
// Tudo é cubo numa grade de 2,3 cm. Cada peça é uma pilha de fatias de largura inteira,
// de baixo pra cima: [altura, largura, fundura, z, x]. O andar é o walkVar.

const Q = 0.023; // o cubo

/* o esqueleto: medidas em metros */
function rig({ hip, thigh, shin, torso, shoulder, hipX, upper, fore }) {
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  g.scale.setScalar(PERSON_SCALE);
  const hips = joint(body, 0, hip),
    spine = joint(hips),
    neck = joint(spine, 0, torso),
    head = joint(neck);
  const legs = [-1, 1].map((d) => {
    const p = joint(hips, d * hipX),
      kn = joint(p, 0, -thigh);
    return { p, kn, d, shin };
  });
  const arms = [-1, 1].map((d) => {
    const p = joint(spine, d * shoulder, torso - 0.05),
      el = joint(p, 0, -upper),
      hd = joint(el, 0, -fore);
    p.rotation.z = d * 0.08;
    return { p, el, hd, d };
  });
  S.add(g);
  return { g, body, spine, neck, head, hips, legs, arms, hip };
}
function walkVar(m, t) {
  const z = m.zombie,
    a = t * (z ? 2.6 : 3.8);
  m.hips.position.y = m.hip - 0.01 + Math.abs(Math.cos(a)) * 0.02;
  m.legs.forEach((l, i) => {
    const p = a + i * Math.PI;
    l.p.rotation.x = Math.sin(p) * (z && i ? 0.18 : 0.34);
    l.kn.rotation.x = Math.max(0, -Math.cos(p)) * 0.55 + (z ? 0.08 : 0);
  });
  m.arms.forEach((r, i) => {
    r.p.rotation.x = z ? -1.15 + Math.sin(a + i) * 0.1 : Math.sin(a + (1 - i) * Math.PI) * 0.26;
    r.el.rotation.x = z ? -0.22 : -0.14;
  });
  m.spine.rotation.x = z ? 0.22 : 0.07;
  m.head.rotation.x = z ? 0.05 : 0.04;
  m.head.rotation.z = z ? Math.sin(a * 0.6) * 0.16 : 0;
}

const tone = (c, f) => shade(c, f);
/* pano e pele: manchas compridas na vertical, pra ter dobra sem virar chiado */
const mottle =
  (c, k = 0.16, sx = 1, sy = 2) =>
  (x, y, z) =>
    tone(c, 1 + (noise(x >> sx, y >> sy, z >> sx) - 0.5) * k);
function stack(v, y, segs, color) {
  for (const [h, w, d, dz = 0, dx = 0] of segs) {
    const x0 = -Math.floor(w / 2) + dx,
      z0 = -Math.floor(d / 2) + dz;
    for (let j = 0; j < h; j++, y++)
      for (let i = 0; i < w; i++)
        for (let k = 0; k < d; k++) {
          const ex = Math.min(i, w - 1 - i),
            ez = Math.min(k, d - 1 - k);
          if (ex + ez < (w > 8 && d > 6 ? 2 : 1)) continue; // quinas
          v.set(x0 + i, y, z0 + k, typeof color == 'function' ? color(x0 + i, y, z0 + k) : color);
        }
  }
  return v;
}
/* o cubo mais da frente (dir 1) ou de trás (-1) de uma coluna */
function front(v, x, y, dir = 1) {
  for (let k = 14; k >= -14; k--) if (v.has(x, y, k * dir)) return k * dir;
  return null;
}
const paint = (v, x, y, c, dir = 1) => {
  const k = front(v, x, y, dir);
  if (k !== null) v.set(x, y, k, c);
};
const bump = (v, x, y, c, dir = 1) => {
  const k = front(v, x, y, dir);
  if (k !== null) v.set(x, y, k + dir, c);
};
const sink = (v, x, y, c) => {
  const k = front(v, x, y);
  if (k !== null) (v.del(x, y, k), v.set(x, y, k - 1, c));
};

const HUMAN = {
  skin: 0xc48a68,
  hair: 0x2b1a12,
  jacket: 0x6e3b22,
  shirt: 0x3d4a36,
  jeans: 0x2b3850,
  boot: 0x2f2118,
  pack: 0x4a5034,
};
const DEAD = { skin: 0x7d8a72, hair: 0x23231a, shirt: 0x6a2c26, jeans: 0x39352c, boot: 0x201b16 };
const BLOOD = 0x571310,
  BONE = 0xcfc3a0,
  DARK = 0x140c0a;

function darkPerson({ zombie = false, fast = true, skin } = {}) {
  const c = { ...(zombie ? DEAD : HUMAN) };
  if (skin) c.skin = skin;
  const m = rig({
      hip: 38 * Q,
      thigh: 19 * Q,
      shin: 19 * Q,
      torso: 24 * Q,
      shoulder: 10 * Q,
      hipX: 3.6 * Q,
      upper: 13 * Q,
      fore: 12 * Q,
    }),
    parts = [],
    part = (vox, parent) => parts.push({ vox, parent });
  const skinC = zombie
      ? (x, y, z) => {
          const n = noise(x >> 1, y >> 1, z >> 1);
          return n > 0.9 ? 0x6d2b24 : tone(c.skin, n < 0.22 ? 0.72 : n > 0.68 ? 1.12 : 1);
        }
      : mottle(c.skin, 0.1, 1, 1),
    jeans = mottle(c.jeans, 0.22),
    top = mottle(zombie ? c.shirt : c.jacket, 0.22),
    boot = mottle(c.boot, 0.2, 1, 0);

  // pernas: coxa, joelho, canela e o coturno
  for (const l of m.legs) {
    const a = stack(
      new Vox(),
      -19,
      [
        [4, 5, 5],
        [6, 5, 6],
        [5, 6, 6],
        [4, 6, 7],
      ],
      jeans,
    );
    for (let y = -14; y < -3; y++) paint(a, l.d < 0 ? -2 : 1, y, tone(c.jeans, 0.7));
    part(a, l.p);
    const b = stack(new Vox(), -19, [[1, 7, 11, 2]], DARK);
    stack(
      b,
      -18,
      [
        [2, 6, 10, 2],
        [1, 6, 8, 1],
        [3, 6, 7],
      ],
      boot,
    );
    stack(
      b,
      -12,
      [
        [2, 6, 7],
        [4, 4, 5],
        [4, 5, 5],
        [2, 5, 6],
      ],
      jeans,
    );
    for (const y of [-16, -14, -13]) (paint(b, -1, y, 0x6b5a40), paint(b, 0, y, 0x6b5a40));
    if (zombie && l.d < 0)
      for (let y = -6; y < 0; y++)
        for (let x = -2; x < 1 + (y % 2); x++)
          paint(b, x, y, noise(x, y, 3) > 0.7 ? BLOOD : tone(c.skin, 0.9));
    part(b, l.kn);
  }

  // tronco: cintura fina, peito, ombro caído
  const t = new Vox();
  stack(t, 0, [[3, 11, 7]], zombie ? jeans : DARK);
  stack(
    t,
    3,
    [
      [4, 10, 6],
      [4, 11, 7],
      [4, 13, 8],
      [5, 15, 8, 0],
      [3, 17, 7],
    ],
    top,
  );
  stack(t, 23, [[1, 11, 6]], top);
  if (!zombie) {
    for (let y = 3; y < 24; y++) {
      const open = y > 18 ? 3 : y > 9 ? 2 : 1;
      for (let x = -open; x < open; x++) paint(t, x, y, tone(c.shirt, y % 5 ? 1 : 0.85));
      if (y > 14)
        (bump(t, -open - 1, y, tone(c.jacket, 1.35)), bump(t, open, y, tone(c.jacket, 1.35)));
      else (paint(t, -open - 1, y, 0x8a7a5a), paint(t, open, y, tone(c.jacket, 0.6)));
    }
    for (const x of [-5, -4, -3, 2, 3, 4]) {
      paint(t, x, 8, tone(c.jacket, 0.55));
      bump(t, x, 7, tone(c.jacket, 0.9));
      paint(t, x, 18, tone(c.jacket, 0.6));
    }
    for (let x = -5; x < 5; x++) bump(t, x, 3, tone(c.jacket, 0.65)); // barra
    for (const x of [-5, 4]) for (let y = 5; y < 22; y++) bump(t, x, y, 0x1f1a14); // alças
    for (const x of [-1, 0]) paint(t, x, 1, 0x8a7440);
  } else {
    // camisa rasgada, costelas e barriga aberta
    for (let y = 9; y < 17; y++)
      for (let x = -6; x < -1; x++) {
        if (noise(x, y, 11) < 0.14) continue;
        sink(t, x, y, y % 2 ? BONE : BLOOD);
      }
    for (let y = 3; y < 8; y++)
      for (let x = 1; x < 5; x++)
        if (noise(x, y, 4) > 0.25) paint(t, x, y, noise(x, y, 5) > 0.6 ? BLOOD : tone(c.skin, 0.8));
    for (let y = 8; y < 23; y++)
      for (let x = -2; x < 5; x++) if (noise(x, y >> 1, 9) > 0.72) paint(t, x, y, BLOOD);
    for (let x = -5; x < 6; x++) if (noise(x, 2, 2) > 0.4) bump(t, x, 3, tone(c.shirt, 0.6));
    stack(t, 23, [[1, 7, 5]], skinC);
  }
  part(t, m.spine);

  // braços e mãos de dedo separado
  for (const r of m.arms) {
    const bare = zombie && r.d > 0;
    const u = stack(
      new Vox(),
      -13,
      [
        [4, 4, 4],
        [4, 4, 5],
        [4, 5, 5],
        [2, 4, 5],
      ],
      top,
    );
    part(u, r.p);
    const f = stack(
      new Vox(),
      -12,
      [[2, 5, 5]],
      bare ? skinC : tone(zombie ? c.shirt : c.jacket, 0.6),
    );
    stack(
      f,
      -10,
      [
        [3, 3, 3],
        [3, 3, 4],
        [3, 4, 4],
        [1, 4, 4],
      ],
      bare ? skinC : top,
    );
    if (bare) {
      for (let y = -9; y < -3; y++) paint(f, 0, y, y % 3 ? BLOOD : BONE);
      stack(f, -1, [[1, 5, 5]], tone(c.shirt, 0.6));
    }
    part(f, r.el);
    const h = new Vox();
    for (let y = -4; y < 0; y++)
      for (let z = -2; z < 2; z++) for (let x = -1; x < 1; x++) h.set(x, y, z, skinC(x, y, z));
    const x = r.d < 0 ? 0 : -1; // dedos dobram pra dentro
    [
      [-2, 3],
      [0, 4],
      [1, 3],
    ].forEach(([z, n], i) => {
      for (let y = 1; y <= n; y++)
        h.set(y == n ? x : r.d < 0 ? -1 : 0, -4 - y, z + (i == 2 ? 1 : 0), skinC(i, y, z));
    });
    for (let y = -4; y < -1; y++) h.set(r.d < 0 ? 0 : -1, y, 3, skinC(y, 3, 1));
    if (zombie) for (const z of [-2, 0, 2]) h.set(r.d < 0 ? -1 : 0, -9, z, DARK);
    part(h, r.hd);
  }

  // cabeça: pescoço, queixo, maxilar, maçãs, testa
  const n = stack(new Vox(), 0, [[3, 5, 5]], skinC);
  part(n, m.neck);
  const h = new Vox();
  stack(
    h,
    2,
    [
      [2, 4, 6, 1],
      [2, 7, 7, 1],
      [2, 8, 8],
      [2, 9, 9],
      [1, 8, 9],
      [3, 10, 9],
      [2, 8, 8],
    ],
    skinC,
  );
  // x vai de -4 a 3 no rosto: o meio fica entre -1 e 0
  const dim = tone(c.skin, 0.62);
  for (const d of [-1, 1]) {
    const col = (i) => (d < 0 ? -1 - i : i); // i = distância do meio
    // órbita funda, com o olho aparecendo
    sink(h, col(1), 10, zombie ? 0xf2e9a0 : DARK);
    sink(h, col(2), 10, zombie ? DARK : 0xd8cfc2);
    for (const i of [1, 2]) paint(h, col(i), 9, dim);
    // sobrancelha rente em cima do olho, mais baixa no meio: cara fechada
    const brow = zombie ? tone(c.skin, 0.5) : c.hair;
    paint(h, col(1), 11, brow);
    for (const i of [2, 3]) paint(h, col(i), 12, brow);
    bump(h, col(3), 8, tone(c.skin, 1.1)); // maçã do rosto
    paint(h, col(3), 6, tone(c.skin, 0.72)); // bochecha funda
    paint(h, col(2), 7, tone(c.skin, 0.82));
    for (let y = 8; y < 10; y++)
      for (let z = -1; z < 1; z++) h.set(d < 0 ? -6 : 5, y, z, tone(c.skin, 0.75)); // orelha
  }
  for (const x of [-1, 0])
    if (zombie)
      (paint(h, x, 8, DARK), paint(h, x, 9, tone(c.skin, 0.9))); // nariz apodrecido
    else {
      bump(h, x, 8, tone(c.skin, 1.06));
      bump(h, x, 7, tone(c.skin, 0.92));
      paint(h, x, 9, tone(c.skin, 1.06));
      paint(h, x, 10, tone(c.skin, 1.04));
    }
  if (zombie) {
    for (let x = -3; x < 3; x++) {
      for (let y = 3; y < 6; y++) sink(h, x, y, DARK);
      if (x % 2) bump(h, x, 5, BONE);
      else bump(h, x, 3, tone(BONE, 0.8));
    }
    for (let y = 1; y < 5; y++) paint(h, 2, y, BLOOD);
    for (let y = 7; y < 10; y++) (paint(h, 3, y, BLOOD), paint(h, 4, y, 0x8a3a30));
    // cabelo ralo, com falhas
    for (const [x, y, z] of [...h.m.values()])
      if ((y >= 14 || (z < -2 && y >= 8)) && noise(x >> 1, y, z >> 1) > 0.45) {
        h.set(x, y, z, c.hair);
        if (y == 15 && noise(x, z, 7) > 0.6) h.set(x, 16, z, c.hair);
      }
  } else {
    const beard = (x, y, z) => tone(c.hair, noise(x, y, z) > 0.8 ? 1.9 : 1 + noise(x, z, y) * 0.35);
    for (const [x, y, z] of [...h.m.values()]) {
      const side = x < -3 || x > 2;
      if (z >= 0 && (y < 6 || (side && y < 10))) h.set(x, y, z, beard(x, y, z));
    }
    for (let x = -3; x < 3; x++) for (let y = 2; y < 5; y++) bump(h, x, y, beard(x, y, 5));
    for (const x of [-2, -1, 0]) h.set(x, 1, 3, beard(x, 1, 3));
    for (let x = -3; x < 3; x++) bump(h, x, 6, beard(x, 6, 6)); // bigode
    for (let x = -2; x < 2; x++) paint(h, x, 5, 0x5a2c24); // boca reta
    // cabelo desgrenhado
    const hair = (x, y, z) => tone(c.hair, noise(x, y >> 1, z) > 0.7 ? 1.5 : 1);
    stack(
      h,
      14,
      [
        [2, 10, 10, -1],
        [1, 8, 8, -1],
      ],
      hair,
    );
    for (const [x, y, z] of [...h.m.values()]) if (z < -1 && y >= 6) h.set(x, y, z, hair(x, y, z));
    for (let x = -5; x < 5; x++)
      for (let z = -6; z < 3; z++) if (noise(x, 17, z >> 1) > 0.62) h.set(x, 17, z, hair(x, 17, z));
    for (let x = -5; x < 5; x++)
      for (let y = 5; y < 13; y++)
        if (noise(x, y >> 2, 3) > 0.25 || y > 8) h.set(x, y, -6, hair(x, y, -6));
    [0, 0, 1, 2, 2, 1, 0, 1].forEach((n, i) => {
      for (let y = 0; y <= n; y++) bump(h, i - 4, 15 - y, hair(i, y, 5)); // mechas na testa
    });
  }
  part(h, m.head);
  // o brilho do olho do morto, que aparece até no escuro
  if (zombie)
    for (const x of [-2, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(Q * 0.8, Q * 0.7, Q * 0.3), EYE);
      eye.position.set((x + 0.5) * Q, 10.5 * Q, (front(h, x, 10) + 1) * Q);
      m.head.add(eye);
    }

  if (!zombie) {
    const p = stack(
      new Vox(),
      6,
      [
        [2, 10, 4, -6],
        [10, 12, 5, -6],
        [2, 10, 4, -6],
      ],
      mottle(c.pack, 0.2),
    );
    stack(p, 7, [[6, 8, 2, -9]], tone(c.pack, 0.75));
    for (let x = -3; x < 3; x++) paint(p, x, 11, DARK, -1);
    stack(p, 20, [[3, 14, 4, -6]], mottle(0x7a6a48, 0.2));
    for (const x of [-4, 3])
      for (let y = 20; y < 23; y++)
        for (let z = -8; z < -4; z++) p.has(x, y, z) && p.set(x, y, z, DARK);
    part(p, m.spine);
  }

  const bones = boneList(m),
    baker = new Baker();
  for (const q of parts)
    if (fast) baker.add(q.vox, Q, [0, 0, 0], bones.indexOf(q.parent), { jitter: 0.045, ao: 0.07 });
    else voxMesh(q.vox, Q, q.parent, 0, 0, 0);
  if (fast) {
    const b = baker.build({ skinned: true });
    skinMesh(m, b.geometry, b.material, bones);
  }
  m.zombie = zombie;
  return m;
}
const VARS = { tu: () => darkPerson(), zumbi: () => darkPerson({ zombie: true }) };

/* luz do "estúdio": fundo preto, chão, luz dura de um lado e um recorte frio atrás */
const STAGE = new THREE.Group();
{
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 48),
    new THREE.MeshStandardMaterial({ color: 0x24221f, roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const rim = new THREE.DirectionalLight(0x8fa8d8, 0.9);
  rim.position.set(-3, 3, -4);
  const key = new THREE.DirectionalLight(0xffd9b0, 0.55);
  key.position.set(1, 1.6, 4);
  STAGE.add(floor, rim, key);
  S.add(STAGE);
}
