'use strict';
// Quatro desenhos em voxel do mesmo personagem: barba, jaqueta marrom, jeans e mochila.
// Tudo é cubo na mesma grade dos zumbis (3,3 cm). Cada um tem a própria proporção,
// então o passo aqui é o walkVar, não o gait() do jogo.

const C4 = {
  skin: 0xd09a72,
  hair: 0x3a2418,
  jacket: 0x8a4f2c,
  shirt: 0x58724c,
  jeans: 0x3d557c,
  boot: 0x4a3022,
  sole: 0x1d1813,
  pack: 0x6f7a46,
  roll: 0xb59a66,
  eye: 0x1b120c,
  mouth: 0x8a4a3c,
};
/* o esqueleto: medidas em metros, cada estilo passa as dele */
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
    const p = joint(spine, d * shoulder, torso - 0.07),
      el = joint(p, 0, -upper),
      hd = joint(el, 0, -fore);
    p.rotation.z = d * 0.09;
    return { p, el, hd, d };
  });
  S.add(g);
  return { g, body, spine, neck, head, hips, legs, arms, hip };
}
function walkVar(m, t) {
  const a = t * 4.2;
  m.hips.position.y = m.hip + Math.abs(Math.cos(a)) * 0.02;
  m.legs.forEach((l, i) => {
    const p = a + i * Math.PI;
    l.p.rotation.x = Math.sin(p) * 0.38;
    l.kn.rotation.x = Math.max(0, -Math.cos(p)) * 0.6;
  });
  m.arms.forEach((r, i) => {
    r.p.rotation.x = Math.sin(a + (1 - i) * Math.PI) * 0.32;
    r.el.rotation.x = -0.18;
  });
}
/* bloco de cubos com as quinas arredondadas em degraus; round = raio em cubos */
function rbox(v, x0, y0, z0, w, h, d, c, round = 0) {
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++)
      for (let z = 0; z < d; z++) {
        const e = [
          [x, w],
          [y, h],
          [z, d],
        ].map(([i, n]) => Math.max(0, round - 0.5 - Math.min(i, n - 1 - i)));
        if (Math.hypot(...e) > round - 0.35 && round) continue;
        v.set(x0 + x, y0 + y, z0 + z, c);
      }
  return v;
}
const dk = (c, f = 0.72) => shade(c, f);
const lt = (c, f = 1.25) => shade(c, f);

/* um desenho = medidas em cubos. As peças contam x de 0 a w-1, z de 0 (costas) a d-1 (frente) */
function voxVar(o) {
  const [tw, th, td] = o.torso,
    [hw, hh, hd] = o.head,
    [lw, ld] = o.leg,
    [aw, ad] = o.arm,
    m = rig({
      hip: (o.thigh + o.shin) * V,
      thigh: o.thigh * V,
      shin: o.shin * V,
      torso: th * V,
      shoulder: ((tw + aw) / 2) * V,
      hipX: (lw / 2 + 0.25) * V,
      upper: o.upper * V,
      fore: o.fore * V,
    }),
    parts = [],
    part = (vox, parent, x, y, z) => parts.push({ vox, parent, off: [x * V, y * V, z * V] });

  for (const l of m.legs) {
    const a = rbox(new Vox(), 0, 0, 0, lw, o.thigh + 1, ld, C4.jeans);
    for (let y = 2; y < o.thigh; y++) a.set(l.d < 0 ? 0 : lw - 1, y, ld >> 1, dk(C4.jeans, 0.8));
    part(a, l.p, -lw / 2, -o.thigh, -ld / 2);
    const bh = o.boot,
      b = rbox(new Vox(), 0, bh, 0, lw, o.shin - bh, ld, C4.jeans);
    rbox(b, 0, 0, 0, lw, bh, ld + 2, C4.boot);
    for (let x = 0; x < lw; x++)
      for (let z = 0; z < ld + 2; z++) b.has(x, 0, z) && b.set(x, 0, z, C4.sole);
    for (const x of [0, lw - 1]) b.del(x, bh - 1, ld + 1); // bico arredondado
    for (let x = 1; x < lw - 1; x++) b.set(x, bh - 1, ld + 1, lt(C4.boot, 1.5));
    for (let x = 0; x < lw; x++) b.set(x, bh, ld - 1, dk(C4.jeans, 0.82)); // barra da calça
    part(b, l.kn, -lw / 2, -o.shin, -ld / 2);
  }

  // tronco: jaqueta aberta com a camisa no meio, gola, bolsos e cinto
  const t = rbox(new Vox(), 0, 0, 0, tw, th, td, C4.jacket, o.round),
    c = tw / 2,
    front = td - 1;
  for (let y = 0; y < th; y++)
    for (let x = 0; x < tw; x++) {
      for (let z = 0; z < td; z++)
        if (y < 2 && t.has(x, y, z)) t.set(x, y, z, y ? C4.sole : C4.jeans);
      const dist = Math.abs(x + 0.5 - c),
        open = y > th - 5 ? 3 : 2;
      if (y >= 2 && dist < open) t.set(x, y, front, C4.shirt);
      else if (y >= 2 && dist < open + 1) t.set(x, y, front, lt(C4.jacket));
    }
  for (const x of [c - 1, c]) t.set(x, 1, front, 0xd8b45a);
  for (const d of [-1, 1])
    for (let i = 3; i < c - 1; i++) {
      const x = d < 0 ? c - 1 - i : c + i;
      (t.set(x, 6, front, dk(C4.jacket)), t.set(x, 5, front, lt(C4.jacket, 1.12)));
    }
  for (let x = 0; x < tw; x++)
    if (Math.abs(x + 0.5 - c) >= 2 && t.has(x, 2, front)) t.set(x, 2, front, dk(C4.jacket, 0.82));
  for (const d of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = d < 0 ? c - 3 - i : c + 2 + i;
      (t.set(x, th - 1 - i, td, lt(C4.jacket)), t.set(x, th - 2 - i, td, lt(C4.jacket)));
    }
  for (const x of [c - 5, c + 4])
    for (let y = 4; y < th; y++) if (t.has(x, y, front)) t.set(x, y, td, 0x2c241a); // alças
  rbox(t, c - 2, th, (td >> 1) - 2, 4, 1, 4, C4.skin);
  part(t, m.spine, -tw / 2, 0, -td / 2);

  for (const r of m.arms) {
    const u = rbox(new Vox(), 0, 0, 0, aw, o.upper + 1, ad, C4.jacket, 2);
    part(u, r.p, -aw / 2, -o.upper, -ad / 2);
    const f = rbox(new Vox(), 0, 0, 0, aw, o.fore, ad, C4.jacket);
    for (let x = 0; x < aw; x++)
      for (let z = 0; z < ad; z++) (f.set(x, 0, z, dk(C4.jacket)), f.set(x, 1, z, lt(C4.jacket)));
    part(f, r.el, -aw / 2, -o.fore, -ad / 2);
    const n = o.hand,
      hnd = rbox(new Vox(), 0, 0, 0, n, n + 1, n, C4.skin, 1.5),
      inner = r.d < 0 ? n : -1;
    (hnd.set(inner, 2, n - 1, C4.skin), hnd.set(inner, 3, n - 1, C4.skin)); // polegar
    part(hnd, r.hd, -n / 2, -n - 1, -n / 2);
  }

  // cabeça
  const h = rbox(new Vox(), 0, 0, 0, hw, hh, hd, C4.skin, o.headRound),
    mid = hw / 2,
    f = hd - 1,
    pair = (k) => [mid - 1 - k, mid + k];
  const skinAt = (x, y, col) => h.has(x, y, f) && h.set(x, y, f, col);
  // barba: pega o queixo e sobe pelas costeletas; a boca fica de fora
  for (const [x, y, z] of [...h.m.values()]) {
    const side = x < 2 || x > hw - 3;
    if (z >= hd / 2 - 1 && (y <= o.mouth || (side && y < o.eye))) h.set(x, y, z, C4.hair);
  }
  for (const x of [0, hw - 1])
    // costeleta liga o cabelo na barba
    for (let y = o.mouth; y < hh - 2; y++)
      for (let z = (hd >> 1) + 1; z < (hd >> 1) + 3; z++) h.has(x, y, z) && h.set(x, y, z, C4.hair);
  for (let x = mid - o.stache; x < mid + o.stache; x++) h.set(x, o.mouth + 1, f, C4.hair);
  for (let x = mid - o.stache; x < mid + o.stache; x++) h.set(x, o.mouth + 1, hd, C4.hair);
  for (let x = mid - 1; x < mid + 1; x++) skinAt(x, o.mouth, C4.mouth);
  for (let x = mid - o.stache + 1; x < mid + o.stache - 1; x++)
    for (let y = 0; y < o.mouth - 1; y++) h.set(x, y, hd, C4.hair); // volume do queixo
  // olhos, sobrancelhas, nariz
  const [ew, eh] = o.eyeSize;
  for (let i = 0; i < ew; i++)
    for (const x of pair(o.eyeGap + i)) {
      for (let j = 0; j < eh; j++) skinAt(x, o.eye + j, C4.eye);
      skinAt(x, o.eye - 1, dk(C4.skin, 0.86));
    }
  if (o.glint)
    for (const x of [mid - 1 - o.eyeGap, mid + o.eyeGap + ew - 1])
      skinAt(x, o.eye + eh - 1, 0xffffff);
  for (let i = -(o.glint ? 0 : 1); i < ew; i++)
    for (const x of pair(o.eyeGap + i)) h.set(x, o.eye + eh + 1, hd, C4.hair);
  for (const x of pair(0)) {
    (h.set(x, o.mouth + 2, hd, dk(C4.skin, 0.9)), skinAt(x, o.mouth + 3, lt(C4.skin, 1.08)));
  }
  for (const x of [-1, hw])
    for (let y = o.eye - 2; y < o.eye + 1; y++)
      for (let z = (hd >> 1) - 1; z < (hd >> 1) + 1; z++) h.set(x, y, z, dk(C4.skin, 0.88));
  o.hair(h, hw, hh, hd);
  part(h, m.head, -hw / 2, 1, -hd / 2);

  // mochila com bolso e saco de dormir
  const pw = tw - 4,
    ph = Math.round(th * 0.65),
    p = rbox(new Vox(), 0, 0, 0, pw, ph, 5, C4.pack, 2);
  rbox(p, 2, 1, -2, pw - 4, ph >> 1, 2, dk(C4.pack, 0.82));
  for (let x = 2; x < pw - 2; x++) p.set(x, ph >> 1, -2, dk(C4.pack, 0.6));
  rbox(p, -1, ph, 0, pw + 2, 4, 4, C4.roll, 2);
  for (const x of [1, pw - 2])
    for (let y = 0; y < 5; y++)
      for (let z = 0; z < 4; z++) p.has(x, ph + y, z) && p.set(x, ph + y, z, 0x2c241a);
  part(p, m.spine, -pw / 2, th - ph - 4, -td / 2 - 5);

  const bones = boneList(m),
    baker = new Baker();
  for (const q of parts) baker.add(q.vox, V, q.off, bones.indexOf(q.parent), { jitter: 0.025 });
  const b = baker.build({ skinned: true });
  skinMesh(m, b.geometry, b.material, bones);
  return m;
}

/* ---------- cabelos ---------- */
const H_ = C4.hair;
/* base: tampa, nuca e lados */
function cap(h, w, hh, d, top = 2) {
  rbox(h, -1, hh - 2, -1, w + 2, top + 2, d + 1, H_, 3);
  for (let x = 0; x < w; x++)
    for (let y = 4; y < hh; y++) (h.set(x, y, 0, H_), x > 0 && x < w - 1 && h.set(x, y, -1, H_));
  for (const x of [-1, w])
    for (let y = hh >> 1; y < hh; y++) for (let z = 0; z < (d >> 1) - 1; z++) h.set(x, y, z, H_);
}
const hairs = {
  // franja reta e lisa
  short: (h, w, hh, d) => {
    cap(h, w, hh, d, 1);
    for (let x = 0; x < w; x++) h.set(x, hh - 2, d - 1, H_);
  },
  // topete grande jogado pro lado
  big: (h, w, hh, d) => {
    cap(h, w, hh, d, 3);
    rbox(h, 1, hh, d - 6, w - 5, 4, 8, H_, 3);
    rbox(h, 3, hh + 2, d - 5, w - 10, 3, 6, H_, 2);
    for (let x = 0; x < w; x++)
      for (let y = hh - 3 + (x > w / 2 ? 1 : 0); y < hh; y++) h.set(x, y, d - 1, H_);
  },
  // mechas
  locks: (h, w, hh, d) => {
    cap(h, w, hh, d, 2);
    for (let x = -1; x <= w; x++)
      for (let z = -1; z < d; z++) {
        const n = noise(x >> 1, 7, z >> 1);
        if (n > 0.45) h.set(x, hh + 2, z, n > 0.75 ? lt(H_, 1.3) : H_);
      }
    for (let x = 0; x < w; x++) {
      const drop = [2, 2, 3, 2, 1, 1, 2, 1, 1, 2, 2, 3, 2, 2][x % 14];
      for (let y = hh - drop; y < hh; y++) h.set(x, y, d - 1, H_);
    }
  },
  // penteado pra trás, com volume na frente
  back: (h, w, hh, d) => {
    cap(h, w, hh, d, 1);
    rbox(h, 0, hh, d - 5, w, 3, 5, H_, 2);
    for (let z = 0; z < d - 1; z += 2) for (let x = 1; x < w - 1; x++) h.set(x, hh, z, lt(H_, 1.2));
  },
};
const DESIGNS = {
  // 1. atarracado: tronco largo, cabeça média
  v1: {
    thigh: 9,
    shin: 11,
    boot: 4,
    leg: [6, 6],
    torso: [16, 17, 9],
    round: 3,
    arm: [5, 6],
    upper: 8,
    fore: 7,
    hand: 4,
    head: [14, 14, 12],
    headRound: 3,
    mouth: 3,
    stache: 4,
    eye: 7,
    eyeGap: 2,
    eyeSize: [2, 2],
    hair: hairs.short,
  },
  // 2. cabeção
  v2: {
    thigh: 5,
    shin: 8,
    boot: 4,
    leg: [5, 6],
    torso: [12, 12, 8],
    round: 3,
    arm: [4, 5],
    upper: 6,
    fore: 5,
    hand: 4,
    head: [20, 18, 16],
    headRound: 5,
    mouth: 4,
    stache: 5,
    eye: 8,
    eyeGap: 3,
    eyeSize: [2, 3],
    glint: true,
    hair: hairs.big,
  },
  // 3. aventureiro: proporção dos zumbis
  v3: {
    thigh: 12,
    shin: 12,
    boot: 4,
    leg: [6, 6],
    torso: [16, 19, 8],
    round: 2,
    arm: [5, 5],
    upper: 10,
    fore: 9,
    hand: 4,
    head: [12, 13, 12],
    headRound: 2,
    mouth: 3,
    stache: 3,
    eye: 7,
    eyeGap: 2,
    eyeSize: [1, 2],
    hair: hairs.locks,
  },
  // 4. esguio: mais alto, cabeça pequena
  v4: {
    thigh: 13,
    shin: 14,
    boot: 4,
    leg: [4, 5],
    torso: [14, 18, 7],
    round: 2,
    arm: [4, 4],
    upper: 10,
    fore: 9,
    hand: 3,
    head: [10, 12, 10],
    headRound: 2,
    mouth: 3,
    stache: 3,
    eye: 7,
    eyeGap: 1,
    eyeSize: [1, 2],
    hair: hairs.back,
  },
};
const VARS = Object.fromEntries(Object.entries(DESIGNS).map(([k, o]) => [k, () => voxVar(o)]));
