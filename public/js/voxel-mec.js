'use strict';
// A mecânica medida em cima da referência do David: as coordenadas abaixo são pixels da vista de frente
// (1020 x 1610), convertidas em voxel (12 px = 1 cubo, ~130 cubos de altura). Usa Grade e tom() do voxel-ref.js.
const PX = 12,
  CX = 567,
  CHAO = 1565;
const vx = (px) => (px - CX) / PX,
  vy = (py) => (CHAO - py) / PX;
const ruido = (x, y, z, n) => hash(Math.floor(x / n), Math.floor(y / n), Math.floor(z / n) + n);

function mecanica(v) {
  const g = new Grade();
  // proporção: cabeça escalada em volta do queixo e pernas esticadas
  const cab = v.cabeca || 1,
    perna = v.perna || 1,
    QUEIXO = vy(385),
    QUADRIL = vy(930),
    sobe = (y) => (y < QUADRIL ? y * perna : y + QUADRIL * (perna - 1));
  let naCabeca = false;
  const poe = (x, y, z, c, liso) => {
    g.set(x, y, z, c, liso === undefined ? true : liso);
  };
  // tecido: manchas em dois tamanhos, como na referência
  const pano = (c, x, y, z, forca = 1) => {
    const a = ruido(x, y, z, 5),
      b = ruido(x + 7, y + 3, z, 3);
    let k = 1;
    if (a > 0.74) k = 1 + 0.17 * forca;
    else if (a < 0.24) k = 1 - 0.14 * forca;
    if (b > 0.84) k += 0.1 * forca;
    return tom(c, k * (0.97 + 0.06 * hash(x, y, z)));
  };
  const dentro = (pts, x, y) => {
    let d = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i],
        [xj, yj] = pts[j];
      if (yi > y != yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
    }
    return d;
  };
  // polígono visto de frente (em pixels), com profundidade z0..z1; `arred` afina as bordas em seção oval
  const forma = (pts, z0, z1, cor, { arred = 0.55, forca = 1, liso = false } = {}) => {
    const p = pts.map(([a, b]) => [vx(a), vy(b)]),
      xs = p.map((q) => q[0]),
      ys = p.map((q) => q[1]),
      zc = (z0 + z1) / 2,
      hz = (z1 - z0) / 2;
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      let a = null,
        b = null;
      for (let x = Math.floor(Math.min(...xs)); x < Math.max(...xs); x++)
        if (dentro(p, x + 0.5, y + 0.5)) {
          if (a === null) a = x;
          b = x;
        }
      if (a === null) continue;
      for (let x = a; x <= b; x++) {
        if (!dentro(p, x + 0.5, y + 0.5)) continue;
        const u = Math.abs((x + 0.5 - (a + b + 1) / 2) / ((b - a + 1) / 2)),
          h = hz * (1 - arred + arred * Math.sqrt(Math.max(0, 1 - u * u * u)));
        const Y = Math.round(sobe(y));
        const alto = Math.max(Y + 1, Math.round(sobe(y + 1)));
        for (let yy = Y; yy < alto; yy++)
          for (let z = Math.round(zc - h); z < Math.round(zc + h); z++)
            poe(x, yy, z, liso ? cor : pano(cor, x, yy, z, forca));
      }
    }
  };
  const ret = (a, b, c, d, z0, z1, cor, o) =>
    forma(
      [
        [a, b],
        [c, b],
        [c, d],
        [a, d],
      ],
      z0,
      z1,
      cor,
      { arred: 0, ...o },
    );
  // pinta só a face da frente que já existe
  const pinta = (a, b, c, d, cor) => {
    for (let x = Math.round(vx(a)); x < Math.round(vx(c)); x++)
      for (let y = Math.round(vy(d)); y < Math.round(vy(b)); y++) {
        const Y = Math.round(sobe(y));
        for (let z = 30; z > -30; z--)
          if (g.has(x, Y, z)) {
            poe(x, Y, z, cor);
            break;
          }
      }
  };

  const casaco = 0x8f6440,
    gola = 0xa87a50,
    jeans = 0x47688c,
    camisa = 0xaaa69c,
    oliva = 0x5c5a33,
    couro = 0x6a4529,
    couroE = 0x4c311e,
    pele = v.pele || 0xecb692,
    metal = 0x9a9a94;

  // pernas (jeans), dobra e botas
  const pernaE = [
      [390, 900],
      [575, 900],
      [560, 1010],
      [525, 1220],
      [515, 1370],
      [378, 1370],
      [380, 1150],
    ],
    pernaD = [
      [560, 900],
      [735, 900],
      [765, 1150],
      [768, 1370],
      [645, 1370],
      [620, 1180],
      [575, 1010],
    ];
  forma(pernaE, -7, 7, jeans);
  forma(pernaD, -7, 7, jeans);
  ret(385, 880, 745, 945, -7, 7, jeans, { arred: 0.4 });
  ret(545, 910, 575, 1000, 5, 7, tom(jeans, 0.82));
  for (const [a, b, c, d] of [
    [405, 1185, 475, 1215],
    [430, 1270, 465, 1305],
    [685, 1195, 745, 1235],
    [660, 1060, 690, 1085],
  ])
    pinta(a, b, c, d, 0xb58a68); // rasgos
  pinta(415, 1215, 470, 1228, 0x9db0c2);
  pinta(690, 1236, 748, 1248, 0x9db0c2);
  ret(735, 1030, 770, 1150, -3, 4, tom(jeans, 0.86), { arred: 0.2 }); // bolso lateral
  ret(365, 1360, 522, 1420, -9, 9, 0x8f9aa2, { arred: 0.35 });
  ret(635, 1360, 780, 1420, -9, 9, 0x8f9aa2, { arred: 0.35 });
  const bota = v.bota || 0x9a6034;
  for (const [a, c] of [
    [360, 510],
    [645, 795],
  ]) {
    ret(a + 20, 1405, c - 20, 1480, -8, 7, tom(bota, 0.85), { arred: 0.3 });
    ret(a, 1460, c, 1548, -8, 9, bota, { arred: 0.35 });
    ret(a + 4, 1495, c - 4, 1548, 8, 13, tom(bota, 1.08), { arred: 0.45 });
    ret(a - 4, 1540, c + 4, 1565, -9, 14, 0x2c1d13, { arred: 0.3, forca: 0.5 });
    for (const y of [1430, 1458, 1486])
      ret(a + 40, y, c - 40, y + 12, y < 1460 ? 6 : 8, y < 1460 ? 9 : 11, 0x4a2e1a);
  }

  // regata e pescoço
  forma(
    [
      [470, 430],
      [665, 430],
      [640, 640],
      [655, 860],
      [475, 860],
      [490, 640],
    ],
    -7,
    7,
    camisa,
    { forca: 1.1 },
  );
  ret(520, 370, 625, 445, -5, 4, tom(pele, 0.84), { arred: 0.5, forca: 0.2 });
  forma(
    [
      [515, 430],
      [625, 430],
      [570, 505],
    ],
    3,
    7,
    tom(pele, 0.96),
    { arred: 0, forca: 0.2 },
  );

  // jaqueta: dois lados abertos, costas, gola e vistas
  const ladoE = [
      [455, 385],
      [520, 400],
      [495, 500],
      [510, 640],
      [500, 760],
      [505, 900],
      [390, 900],
      [405, 700],
      [360, 520],
      [390, 420],
    ],
    ladoD = [
      [625, 400],
      [690, 385],
      [760, 420],
      [790, 520],
      [720, 700],
      [735, 900],
      [625, 900],
      [632, 760],
      [620, 640],
      [648, 500],
    ];
  forma(ladoE, -8, 9, casaco, { arred: 0.4 });
  forma(ladoD, -8, 9, casaco, { arred: 0.4 });
  ret(420, 400, 720, 880, -8, -4, casaco, { arred: 0.3 });
  for (const pts of [
    [
      [455, 385],
      [525, 385],
      [498, 505],
      [505, 560],
      [455, 500],
      [475, 470],
      [440, 450],
    ],
    [
      [620, 385],
      [690, 385],
      [705, 450],
      [670, 470],
      [690, 500],
      [640, 560],
      [648, 500],
    ],
  ])
    forma(pts, 7, 11, gola, { arred: 0, forca: 0.6 });
  ret(488, 520, 512, 870, 8, 10, gola, { forca: 0.5 });
  ret(620, 520, 644, 870, 8, 10, gola, { forca: 0.5 });
  for (const a of [405, 660]) {
    ret(a, 568, a + 55, 598, 8, 11, 0x8d8678, { forca: 0.3 });
    ret(a, 600, a + 55, 610, 8, 10, tom(casaco, 0.6));
  }
  ret(388, 872, 505, 900, -9, 9, tom(casaco, 0.72), { arred: 0.4 });
  ret(625, 872, 737, 900, -9, 9, tom(casaco, 0.72), { arred: 0.4 });

  // braços
  for (const [cima, baixo, punho, luva, mao] of [
    [
      [
        [395, 425],
        [430, 520],
        [360, 700],
        [280, 660],
        [330, 500],
      ],
      [
        [285, 650],
        [368, 690],
        [338, 880],
        [232, 855],
        [245, 770],
      ],
      [225, 838, 345, 880],
      [
        [228, 875],
        [330, 895],
        [312, 975],
        [212, 950],
      ],
      [282, 950, 325, 1000],
    ],
    [
      [
        [720, 425],
        [775, 430],
        [850, 640],
        [780, 690],
        [715, 520],
      ],
      [
        [775, 660],
        [865, 630],
        [910, 850],
        [815, 885],
      ],
      [810, 850, 915, 890],
      [
        [812, 885],
        [912, 885],
        [918, 972],
        [820, 972],
      ],
      [822, 950, 905, 1015],
    ],
  ]) {
    forma(cima, -6, 6, casaco, { arred: 0.5 });
    forma(baixo, -5, 6, casaco, { arred: 0.5 });
    ret(punho[0], punho[1], punho[2], punho[3], -6, 7, tom(casaco, 0.82), { arred: 0.4 });
    forma(luva, -5, 6, 0x35322b, { arred: 0.45, forca: 0.7 });
    ret(...mao, -3, 4, pele, { arred: 0.4, forca: 0.25 });
    for (let i = mao[0] + 12; i < mao[2]; i += 24)
      ret(i, mao[1] + 20, i + 3, mao[3], 3, 4, tom(pele, 0.72));
  }
  ret(798, 515, 838, 575, -2, 6, 0x8296a2, { forca: 0.3 }); // emblema

  // cinto, fivela, bolsas, rádio e coldre
  ret(495, 848, 642, 908, -8, 9, couroE);
  ret(530, 850, 600, 908, 8, 11, metal, { forca: 0.3 });
  ret(548, 866, 582, 892, 10, 11, 0x55554f);
  for (const [a, c] of [
    [368, 462],
    [648, 718],
  ]) {
    ret(a, 830, c, 950, 5, 13, couro, { arred: 0.25 });
    ret(a - 4, 828, c + 4, 868, 6, 14, tom(couro, 1.15), { arred: 0.2 });
    ret((a + c) / 2 - 12, 855, (a + c) / 2 + 12, 880, 13, 15, 0x77756a);
  }
  ret(712, 815, 792, 975, 6, 14, 0x2c3226, { arred: 0.2 });
  ret(722, 830, 790, 905, 13, 15, 0x566b3e);
  ret(752, 860, 788, 882, 14, 16, 0xd7dccb);
  for (const a of [724, 752]) ret(a, 752, a + 14, 815, 8, 10, 0x1b1e16);
  ret(342, 985, 412, 1130, 3, 11, couroE, { arred: 0.25 });
  ret(336, 975, 416, 1020, 4, 12, couro);
  forma(
    [
      [385, 1062],
      [535, 1095],
      [532, 1135],
      [385, 1105],
    ],
    -8,
    8,
    couro,
    { arred: 0.4 },
  );

  // mochila, saco de dormir e alças
  ret(405, 420, 735, 860, -19, -8, oliva, { arred: 0.25 });
  ret(440, 600, 700, 760, -23, -18, tom(oliva, 1.1), { arred: 0.2 });
  ret(455, 780, 685, 930, -17, -8, tom(oliva, 0.88), { arred: 0.25 });
  for (const a of [372, 712]) ret(a, 640, a + 55, 830, -17, -10, tom(oliva, 0.94), { arred: 0.3 });
  for (const a of [455, 665]) ret(a, 440, a + 16, 790, -25, -22, couro);
  for (let x = Math.round(vx(340)); x < vx(800); x++)
    for (let y = Math.round(vy(440)); y < vy(292); y++)
      for (let z = -22; z < -8; z++) {
        const r = Math.hypot(y + 0.5 - vy(366), z + 0.5 + 15);
        if (r > 6.3) continue;
        const ponta = x < vx(358) || x > vx(780),
          fita = (x > vx(410) && x < vx(432)) || (x > vx(708) && x < vx(730));
        const c = fita
          ? couro
          : ponta && Math.floor(r / 1.6) % 2
            ? 0x77704f
            : y > vy(360)
              ? 0xa89f76
              : 0x7d7a52;
        poe(x, Math.round(sobe(y)), z, pano(c, x, y, z, 0.6));
      }
  for (const [a, c] of [
    [470, 525],
    [668, 722],
  ]) {
    const pts = (y0, y1, dx0, dx1) => [
      [a + dx0, y0],
      [c + dx0, y0],
      [c + dx1, y1],
      [a + dx1, y1],
    ];
    const d = a < 567 ? -1 : 1;
    forma(pts(385, 600, -d * 4, d * 8), 9, 12, oliva, { arred: 0, forca: 0.5 });
    forma(pts(600, 800, d * 14, d * 30), 8, 10, tom(oliva, 0.85), { arred: 0, forca: 0.5 });
    ret(a - 2 + d * 8, 555, c + 2 + d * 8, 580, 11, 14, tom(oliva, 0.65));
    ret(a + 5, 385, c - 5, 400, -8, 10, oliva);
  }

  // cabeça: escala própria em volta do queixo
  const antes = new Set(g.m.keys());
  naCabeca = true;
  const cabelo = v.cabelo || 0x5a2a20,
    bone = 0x55544c;
  ret(455, 205, 690, 388, -11, 9, pele, { arred: 0.16, forca: 0.18 });
  for (const [x, y] of [
    [455, 365],
    [670, 365],
    [455, 385],
    [670, 385],
    [478, 385],
    [648, 385],
  ])
    for (let i = Math.round(vx(x)); i < Math.round(vx(x + 24)); i++)
      for (let j = Math.round(vy(y + 2)); j < Math.round(vy(y - 22)); j++)
        for (let z = -12; z < 11; z++) g.del(i, Math.round(sobe(j)), z);
  ret(437, 245, 458, 315, -3, 3, tom(pele, 0.92), { forca: 0.2 });
  ret(687, 245, 708, 315, -3, 3, tom(pele, 0.92), { forca: 0.2 });
  // cabelo: laterais, costas e mechas na frente da orelha
  ret(448, 190, 697, 300, -13, -6, cabelo, { arred: 0.3 });
  ret(455, 290, 690, 360, -13, -8, cabelo, { arred: 0.4 });
  for (const [a, c] of [
    [447, 483],
    [662, 698],
  ]) {
    ret(a, 195, c, 245, -6, 11, cabelo, { arred: 0.2 });
    ret(a + (a < 567 ? 0 : 10), 245, c - (a < 567 ? 10 : 0), 340, 3, 11, tom(cabelo, 0.9));
    ret(a + (a < 567 ? 12 : 8), 330, c - (a < 567 ? 8 : 12), 375, 6, 10, tom(cabelo, 0.85));
  }
  ret(478, 188, 668, 206, 4, 10, tom(cabelo, 0.9));
  // rosto
  const z = 9,
    face = (a, b, c, d, cor, fundo = z - 1, alto = z) =>
      ret(a, b + 12, c, d + 12, fundo, alto, cor, { liso: true });
  face(483, 214, 550, 240, 0x3d1d16, 8, v.sobrancelha || 10);
  face(592, 214, 662, 240, 0x3d1d16, 8, v.sobrancelha || 10);
  if (v.olho == 'serio') {
    for (const [a, c] of [
      [497, 545],
      [600, 648],
    ]) {
      face(a, 244, c, 258, tom(pele, 0.74)); // pálpebra pesada
      face(a, 258, c, 282, 0x17151a);
      face(a < 567 ? a : c - 12, 262, a < 567 ? a + 12 : c, 282, 0xd9d0c3);
    }
  } else {
    for (const a of [505, 607]) {
      face(a, 245, a + 36, 282, 0x181b24);
      face(a < 567 ? a - 12 : a + 36, 257, a < 567 ? a : a + 48, 282, 0xe6ded2);
      face(a + 12, 250, a + 24, 262, 0x5d6b86);
    }
  }
  ret(555, 285, 585, 318, 8, 11, tom(pele, 0.94), { liso: true });
  face(555, 312, 585, 322, tom(pele, 0.78));
  face(540, 332, 598, 350, v.boca || 0xa65448);
  if (v.sujeira)
    for (const [a, b] of [
      [490, 300],
      [502, 312],
      [640, 296],
      [628, 345],
    ])
      face(a, b, a + 22, b + 12, tom(pele, 0.74));
  // boné virado pra trás, em anéis
  for (let y = Math.round(vy(198)); y < vy(22); y++) {
    const py = CHAO - y * PX,
      t = Math.max(0, (150 - py) / 130),
      rx = (137 / PX) * Math.sqrt(Math.max(0.08, 1 - t * t * 0.82)),
      rz = 11 * (rx / (137 / PX));
    for (let x = -16; x < 16; x++)
      for (let w = -16; w < 16; w++)
        if (Math.hypot((x + 0.5) / rx, (w + 2.5) / rz) <= 1) {
          const c = py > 172 ? tom(bone, 0.8) : pano(bone, x, y, w, 0.5);
          poe(x, Math.round(sobe(y)), w, c);
        }
  }
  ret(548, 18, 592, 34, -3, 1, tom(bone, 0.75), { arred: 0.4 });
  // abertura na testa com a fivela do boné
  for (let x = Math.round(vx(525)); x < vx(612); x++)
    for (let y = Math.round(vy(172)); y < vy(118); y++)
      for (let w = 5; w < 16; w++) {
        if (y > vy(135) && (x < vx(538) || x > vx(598))) continue;
        const Y = Math.round(sobe(y));
        if (w > 9) g.del(x, Y, w);
        else poe(x, Y, w, y > vy(145) ? cabelo : pele);
      }
  ret(512, 170, 625, 190, 9, 12, 0x33322c, { liso: true });
  ret(440, 176, 700, 200, -20, -12, tom(bone, 0.9), { arred: 0.5 }); // aba, virada pra trás
  // rabo de cavalo
  ret(548, 190, 592, 215, -17, -13, 0x35557c, { arred: 0.4 });
  forma(
    [
      [540, 200],
      [605, 200],
      [620, 300],
      [590, 450],
      [560, 520],
      [545, 380],
      [525, 290],
    ],
    -26,
    -17,
    tom(cabelo, 1.12),
    { arred: 0.6 },
  );
  naCabeca = false;
  if (cab != 1) {
    // encolhe a cabeça em volta da base do queixo
    const ox = 0,
      oy = sobe(QUEIXO),
      oz = -1,
      novos = [];
    for (const [k, q] of g.m)
      if (!antes.has(k) && q[1] >= oy - 1) {
        novos.push(q);
        g.m.delete(k);
      }
    for (const [x, y, w, c, l] of novos)
      g.set(
        Math.floor(ox + (x + 0.5 - ox) * cab),
        Math.floor(oy + (y + 0.5 - oy) * cab),
        Math.floor(oz + (w + 0.5 - oz) * cab),
        c,
        l,
      );
  }

  // taco com arame farpado
  const p0 = [vx(352), sobe(vy(850)), -3],
    mao = [vx(285), sobe(vy(965)), 2],
    p1 = [vx(70), sobe(vy(1420)), 16],
    madeira = 0xc4955a;
  g.traco(p0, mao, 1.6, 2, 0x5b3a22);
  g.traco(mao, p1, 2.1, 5.2, madeira);
  for (const [k, q] of g.m) if (q[3] == madeira) q[4] = false;
  const eixo = p1.map((a, j) => a - mao[j]),
    len = Math.hypot(...eixo),
    e = eixo.map((a) => a / len),
    u = [e[1], -e[0], 0].map((a) => a / Math.hypot(e[0], e[1])),
    w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
  for (const t of [0.56, 0.68, 0.8, 0.9]) {
    const c = mao.map((a, j) => a + eixo[j] * t),
      r = 2.1 + 3.1 * t + 0.5;
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2,
        q = (R, s = 0) =>
          c.map((b, j) => Math.round(b + (Math.cos(a) * u[j] + Math.sin(a) * w[j]) * R + e[j] * s));
      poe(...q(r, Math.sin(a * 2)), 0x8b9094);
      if (i % 11 == 0) {
        poe(...q(r + 1), 0xb9bfc3);
        poe(...q(r + 2), 0xc9ced2);
      }
    }
  }

  // pedestal
  for (let x = -38; x < 38; x++)
    for (let d = -34; d < 34; d++) {
      const r = Math.max(
        Math.abs(x + 0.5),
        Math.abs(d + 0.5),
        (Math.abs(x + 0.5) + Math.abs(d + 0.5)) * 0.72,
      );
      if (r > 34) continue;
      for (let y = -8; y < 0; y++)
        if (y < -4 || r < 31) {
          const top = y == -1,
            m = ruido(x, 0, d, 3);
          poe(
            x,
            y,
            d,
            top
              ? m > 0.82
                ? 0x6e5a46
                : m < 0.2
                  ? 0x4a453f
                  : 0x59524a
              : tom(0x35312c, y == -5 ? 1.2 : 1),
          );
        }
    }
  return g;
}
