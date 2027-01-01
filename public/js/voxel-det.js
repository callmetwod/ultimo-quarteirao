'use strict';
// O personagem "detalhado": proporção de gente, cubo de 1,7 cm e formas arredondadas.
// As peças são esculpidas em metros, cada uma na sua junta; o andar é o mesmo do jogo.

const H = 1 / 60; // tamanho do cubo
const cell = (v) => Math.floor(v / H);
const mid = (i) => (i + 0.5) * H;
const lerp = (a, b, t) => a + (b - a) * t;

/* "tubo" de seção arredondada: anéis [y, meia largura, meia fundura, x, z], de baixo pra cima.
   cor: número ou função(x, y, z). p maior deixa a seção mais quadrada */
function tube(v, rings, color, p = 2.4) {
  for (let j = cell(rings[0][0]); j <= cell(rings[rings.length - 1][0] - 1e-6); j++) {
    const y = mid(j);
    let n = 0;
    while (n < rings.length - 2 && y > rings[n + 1][0]) n++;
    const a = rings[n],
      b = rings[n + 1],
      t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1),
      rx = lerp(a[1], b[1], t),
      rz = lerp(a[2], b[2], t),
      cx = lerp(a[3] || 0, b[3] || 0, t),
      cz = lerp(a[4] || 0, b[4] || 0, t);
    for (let i = cell(cx - rx); i <= cell(cx + rx); i++)
      for (let k = cell(cz - rz); k <= cell(cz + rz); k++) {
        const x = mid(i),
          z = mid(k);
        if (Math.abs((x - cx) / rx) ** p + Math.abs((z - cz) / rz) ** p > 1) continue;
        v.set(i, j, k, typeof color == 'function' ? color(x, y, z) : color);
      }
  }
  return v;
}
function ball(v, cx, cy, cz, rx, ry, rz, color) {
  for (let i = cell(cx - rx); i <= cell(cx + rx); i++)
    for (let j = cell(cy - ry); j <= cell(cy + ry); j++)
      for (let k = cell(cz - rz); k <= cell(cz + rz); k++)
        if (((mid(i) - cx) / rx) ** 2 + ((mid(j) - cy) / ry) ** 2 + ((mid(k) - cz) / rz) ** 2 <= 1)
          v.set(i, j, k, color);
}
/* o cubo mais da frente (ou de trás, dir -1) numa coluna */
function face(v, i, j, dir = 1) {
  for (let k = 20; k >= -20; k--) if (v.has(i, j, k * dir)) return k * dir;
  return null;
}
const paint = (v, i, j, c, dir) => {
  const k = face(v, i, j, dir);
  if (k !== null) v.set(i, j, k, c);
};
const bump = (v, i, j, c, dir = 1) => {
  const k = face(v, i, j, dir);
  if (k !== null) v.set(i, j, k + dir, c);
};
/* pano: manchas um pouco maiores que um cubo e dobras */
const cloth =
  (c, fold = 0) =>
  (x, y, z) => {
    const n = noise(cell(x) >> 1, cell(y) >> 1, cell(z) >> 1),
      crease = fold && Math.sin(y * 62 + x * 23 + z * 17) > 0.9 ? -fold : 0;
    return shade(c, 0.93 + n * 0.14 + crease);
  };

function detailPerson(o) {
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  g.scale.setScalar(PERSON_SCALE);
  const hips = joint(body, 0, HIP),
    spine = joint(hips, 0, 0.06),
    neck = joint(spine, 0, TORSO),
    head = joint(neck);
  const parts = [],
    part = (vox, parent, jitter = 0.05) => parts.push({ vox, parent, jitter });
  const skin = o.skin,
    jacket = o.jacket || o.shirt,
    boot = 0x4a3524;

  const legs = [-1, 1].map((d) => {
    const th = joint(hips, d * 0.095),
      kn = joint(th, 0, -LEG / 2);
    const a = tube(
      new Vox(),
      [
        [-0.43, 0.064, 0.07],
        [-0.2, 0.077, 0.085],
        [0.03, 0.086, 0.1],
      ],
      cloth(o.pants, 0.1),
    );
    for (let j = cell(-0.38); j < cell(0); j++) paint(a, cell(d * 0.06), j, shade(o.pants, 0.72));
    part(a, th);
    const b = tube(
      new Vox(),
      [
        [-0.31, 0.066, 0.074],
        [-0.27, 0.056, 0.062],
        [-0.16, 0.06, 0.068],
        [0.035, 0.064, 0.072],
      ],
      cloth(o.pants, 0.14),
    );
    // bota: cano, peito do pé e sola
    tube(
      b,
      [
        [-0.4, 0.068, 0.12, 0, 0.035],
        [-0.355, 0.07, 0.122, 0, 0.035],
        [-0.33, 0.064, 0.085, 0, 0.005],
        [-0.28, 0.062, 0.072],
      ],
      cloth(boot),
      3,
    );
    tube(
      b,
      [
        [-0.4, 0.074, 0.128, 0, 0.036],
        [-0.375, 0.074, 0.128, 0, 0.036],
      ],
      0x1d1712,
      3,
    );
    for (const y of [-0.345, -0.315, -0.285])
      for (let i = -2; i < 2; i++) bump(b, i, cell(y), i == -2 || i == 1 ? 0x2a1f16 : 0xc9b48a);
    part(b, kn);
    return { p: th, kn };
  });

  const h0 = new Vox();
  tube(
    h0,
    [
      [-0.09, 0.14, 0.09],
      [-0.02, 0.162, 0.108],
      [0.08, 0.15, 0.1],
    ],
    cloth(o.pants),
    2.8,
  );
  part(h0, hips);

  // tronco: cintura, peito e ombro caindo
  const t = tube(
    new Vox(),
    [
      [-0.03, 0.16, 0.108],
      [0.14, 0.158, 0.105],
      [0.38, 0.2, 0.13],
      [0.52, 0.218, 0.12],
      [0.58, 0.19, 0.1],
      [0.64, 0.09, 0.08],
    ],
    cloth(jacket, 0.13),
    2.8,
  );
  for (const [x, y, z, c] of [...t.m.values()]) {
    // barra da jaqueta, cinto e o começo da calça por baixo
    if (y < cell(0.02)) t.set(x, y, z, y >= cell(-0.005) ? 0x2a2019 : c);
    else if (y < cell(0.055)) t.set(x, y, z, shade(jacket, 0.7));
  }
  for (let i = -2; i < 2; i++) bump(t, i, cell(0.005), 0xc0a45e);
  if (o.jacket) {
    for (let j = cell(0.03); j <= cell(0.6); j++) {
      const w = j > cell(0.44) ? 3 + ((j - cell(0.44)) >> 2) : 3;
      for (let i = -w; i < w; i++) paint(t, i, j, shade(o.shirt, 0.95 + noise(i, j, 1) * 0.1));
      for (const i of [-w - 1, w]) bump(t, i, j, shade(jacket, 1.25)); // beirada aberta
    }
    for (let j = cell(0.46); j <= cell(0.6); j++) {
      const w = 5 + ((j - cell(0.46)) >> 1);
      for (const i of [-w - 1, -w, w - 1, w]) bump(t, i, j, shade(jacket, 1.12)); // gola virada
    }
    for (const s of [-1, 1])
      for (let i = 5; i < 10; i++) {
        const x = s < 0 ? -i - 1 : i;
        bump(t, x, cell(0.36), shade(jacket, 0.78)); // tampa do bolso do peito
        paint(t, x, cell(0.15), shade(jacket, 0.68));
      }
  }
  if (o.pack)
    for (const i of [-7, -6, 5, 6])
      for (let j = cell(0.2); j <= cell(0.62); j++) bump(t, i, j, 0x33291c);
  tube(
    t,
    [
      [0.6, 0.052, 0.056],
      [0.69, 0.05, 0.054],
    ],
    skin,
    2,
  );
  part(t, spine);

  if (o.pack) {
    const c = o.pack,
      p = tube(
        new Vox(),
        [
          [0.08, 0.12, 0.06, 0, -0.175],
          [0.14, 0.148, 0.085, 0, -0.2],
          [0.44, 0.14, 0.08, 0, -0.195],
          [0.53, 0.1, 0.05, 0, -0.165],
        ],
        cloth(c, 0.1),
        3.4,
      );
    tube(
      p,
      [
        [0.12, 0.09, 0.028, 0, -0.29],
        [0.27, 0.085, 0.026, 0, -0.285],
      ],
      cloth(shade(c, 0.82)),
      3.4,
    );
    for (let i = -8; i < 8; i++) paint(p, i, cell(0.38), shade(c, 0.6), -1);
    for (const i of [-5, 4])
      for (let j = cell(0.3); j < cell(0.46); j++) bump(p, i, j, 0x2c241a, -1);
    // saco de dormir enrolado em cima
    for (let i = cell(-0.15); i < cell(0.15); i++)
      for (let j = -3; j < 3; j++)
        for (let k = -3; k < 3; k++)
          if ((j + 0.5) ** 2 + (k + 0.5) ** 2 < 9.5)
            p.set(
              i,
              cell(0.56) + j,
              cell(-0.17) + k,
              Math.abs(i + 0.5) == 5.5 ? 0x2c241a : 0x8f7d52,
            );
    part(p, spine);
  }

  // cabeça: queixo estreito, maçã do rosto e crânio arredondado
  const h = tube(
    new Vox(),
    [
      [0.035, 0.068, 0.08, 0, 0.022],
      [0.085, 0.108, 0.112, 0, 0.012],
      [0.17, 0.132, 0.13],
      [0.27, 0.134, 0.136, 0, -0.005],
      [0.33, 0.11, 0.115, 0, -0.012],
      [0.355, 0.07, 0.08, 0, -0.015],
    ],
    (x, y, z) => shade(skin, 0.97 + noise(cell(x), cell(y), cell(z)) * 0.06),
    2.5,
  );
  const dark = shade(skin, 0.74),
    J = cell(0.19); // linha dos olhos
  for (const s of [-1, 1]) {
    // olho: branco, íris, branco, bem centrado; pálpebra e sobrancelha por cima
    const at = (n) => (s < 0 ? -n - 1 : n);
    for (const n of [2, 3, 4]) {
      paint(h, at(n), J, n == 3 ? 0x21140c : 0xe9e2d4);
      paint(h, at(n), J + 1, dark);
    }
    paint(h, at(2), J - 1, shade(skin, 0.9));
    for (const n of [1, 2, 3, 4, 5]) bump(h, at(n), J + 2 + (n == 5 ? -1 : 0), o.brow);
    // orelha
    const ex = s < 0 ? cell(-0.132) - 1 : cell(0.132) + 1;
    for (let j = J - 3; j <= J; j++)
      for (let k = -2; k < 1; k++)
        h.set(ex, j, k, j == J - 1 && k == -1 ? dark : shade(skin, 0.92));
  }
  // nariz: cana fina e ponta mais larga
  for (let j = J - 3; j <= J; j++) for (const i of [-1, 0]) bump(h, i, j, shade(skin, 1.03));
  for (const i of [-2, -1, 0, 1]) bump(h, i, J - 4, shade(skin, 0.93));
  for (let i = -3; i < 3; i++) paint(h, i, J - 7, 0x8a4c3b);
  if (o.beard) {
    const b = (x, y, z) => shade(o.beard, 0.88 + noise(x, y, z) * 0.28);
    for (const [x, y, z] of [...h.m.values()]) {
      const side = Math.abs(x + 0.5) > 6 && y < J - 1 && z > -3,
        jaw = y < J - 5 && z > -1,
        lips = y >= J - 7 && y <= J - 6 && Math.abs(x + 0.5) < 3;
      if ((side || jaw) && !lips) h.set(x, y, z, b(x, y, z));
    }
    for (let i = -4; i < 4; i++) bump(h, i, J - 5, b(i, 1, 1)); // bigode
    for (let i = -4; i < 4; i++)
      for (let j = cell(0.035); j < J - 8; j++) bump(h, i, j, b(i, j, 2));
  }
  if (o.hair) {
    const c = (x, y, z) => shade(o.hair, 0.82 + noise(x, y >> 1, z) * 0.42);
    // uma camada por cima do crânio, com a linha do cabelo irregular
    const skull = [...h.m.values()];
    for (const [x, y, z] of skull) {
      const yy = mid(y),
        zz = mid(z),
        line = zz > 0.08 ? 0.275 : zz > -0.01 ? 0.235 : zz > -0.07 ? 0.17 : 0.13;
      if (yy < line + (noise(x, 3, z) - 0.5) * 0.035) continue;
      for (const [a, bb, cc] of NEAR.map((n) => n[0]))
        if (!h.has(x + a, y + bb, z + cc) && bb >= 0)
          h.set(x + a, y + bb, z + cc, c(x + a, y + bb, z + cc));
    }
    // mechas: a franja cai pro lado e o alto fica arrepiado
    for (let n = 0; n < 46; n++) {
      const a = noise(n, 1, 1) * Math.PI * 2,
        r = Math.sqrt(noise(n, 2, 2)),
        x = Math.cos(a) * r * 0.11,
        z = Math.sin(a) * r * 0.11 - 0.005,
        y = 0.36 - r * r * 0.04 + noise(n, 4, 4) * 0.018;
      ball(h, x, y, z, 0.03, 0.022, 0.034, shade(o.hair, 0.8 + noise(n, 5, 5) * 0.45));
    }
    for (let n = 0; n < 9; n++) {
      const x = -0.09 + n * 0.022;
      ball(
        h,
        x,
        0.305 - (n > 4 ? (n - 4) * 0.008 : 0) + noise(n, 6, 6) * 0.015,
        0.125,
        0.019,
        0.03,
        0.024,
        shade(o.hair, 0.85 + noise(n, 7, 7) * 0.4),
      );
    }
  }
  part(h, head, 0.025);

  const arms = [-1, 1].map((d) => {
    const sh = joint(spine, d * 0.265, TORSO * 0.86),
      el = joint(sh, 0, -ARM / 2),
      hd = joint(el, 0, -ARM / 2 + 0.05);
    const sleeve = cloth(o.sleeves ? jacket : skin, 0.12);
    const u = tube(
      new Vox(),
      [
        [-0.35, 0.052, 0.056],
        [-0.14, 0.057, 0.064],
        [0.01, 0.068, 0.074, -d * 0.008],
        [0.07, 0.04, 0.05, -d * 0.035],
      ],
      sleeve,
    );
    part(u, sh);
    const f = tube(
      new Vox(),
      [
        [-0.29, 0.038, 0.044],
        [-0.16, 0.05, 0.056],
        [0.02, 0.053, 0.06],
      ],
      sleeve,
    );
    if (o.sleeves)
      tube(
        f,
        [
          [-0.31, 0.044, 0.05],
          [-0.26, 0.046, 0.052],
        ],
        shade(jacket, 0.72),
      );
    part(f, el);
    // mão fechada de leve: palma, dedos juntos com o vinco entre eles e o polegar
    const c = o.gloves || skin,
      m = tube(
        new Vox(),
        [
          [-0.12, 0.022, 0.034, -d * 0.006, 0.006],
          [-0.085, 0.027, 0.046],
          [-0.03, 0.028, 0.044],
          [-0.01, 0.03, 0.038],
        ],
        c,
        3,
      );
    for (let j = cell(-0.12); j < cell(-0.07); j++)
      for (const k of [-1, 1]) {
        const i = d > 0 ? cell(0.02) : cell(-0.02);
        if (m.has(i, j, k)) m.set(i, j, k, shade(c, 0.8));
      }
    tube(
      m,
      [
        [-0.085, 0.013, 0.014, -d * 0.022, 0.05],
        [-0.04, 0.018, 0.02, -d * 0.014, 0.038],
      ],
      shade(c, 0.93),
      2,
    );
    part(m, hd, 0.02);
    return { p: sh, el, hd };
  });

  S.add(g);
  const m = { g, body, spine, neck, head, legs, arms, hips };
  const bones = boneList(m),
    baker = new Baker();
  for (const q of parts)
    baker.add(q.vox, H, [0, 0, 0], bones.indexOf(q.parent), { jitter: q.jitter });
  const built = baker.build({ skinned: true });
  skinMesh(m, built.geometry, built.material, bones);
  return m;
}
