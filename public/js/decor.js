'use strict';
// Decoração dos interiores, com cara de casa, mercado e repartição brasileira.
// É só cenário (não guarda item); as peças grandes têm colisão

const WOOD = 0x6e4a2e,
  WHITE = 0xe4e2da,
  STEEL = 0xaeb4b8;

function legs(g, w, d, h, c) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) put(g, 0.06, h, 0.06, c, (a * w) / 2, h / 2, (b * d) / 2);
}
function chair(g, x, z, rot, c) {
  const s = new THREE.Group();
  s.position.set(x, 0, z);
  s.rotation.y = rot;
  g.add(s);
  put(s, 0.4, 0.05, 0.4, c, 0, 0.45, 0);
  put(s, 0.4, 0.45, 0.05, c, 0, 0.72, -0.18);
  legs(s, 0.32, 0.32, 0.43, c);
}
/* cada peça: [largura, fundo da colisão (0 = sem colisão), desenho]. Frente virada pra +z */
const DECOR = {
  cama: [
    1.4,
    1.9,
    (g, c) => {
      put(g, 1.42, 0.22, 1.92, WOOD, 0, 0.2, 0);
      put(g, 1.34, 0.2, 1.84, WHITE, 0, 0.4, 0);
      put(g, 1.38, 0.08, 1.2, c, 0, 0.52, 0.32); // colcha
      for (let i = 0; i < 3; i++)
        put(g, 1.4, 0.09, 0.08, shade(c, 1.25), 0, 0.525, -0.05 + i * 0.36);
      for (const a of [-0.34, 0.34]) put(g, 0.5, 0.12, 0.34, 0xf1ece0, a, 0.55, -0.68);
      put(g, 1.46, 0.9, 0.08, shade(WOOD, 0.8), 0, 0.5, -0.96);
    },
  ],
  solteiro: [
    0.9,
    1.85,
    (g, c) => {
      put(g, 0.92, 0.22, 1.87, WOOD, 0, 0.2, 0);
      put(g, 0.86, 0.18, 1.8, WHITE, 0, 0.39, 0);
      put(g, 0.89, 0.08, 1.2, c, 0, 0.5, 0.3);
      put(g, 0.55, 0.11, 0.32, 0xf1ece0, 0, 0.52, -0.66);
      put(g, 0.94, 0.75, 0.07, shade(WOOD, 0.8), 0, 0.42, -0.93);
    },
  ],
  mesa: [
    1,
    0.8,
    (g, c) => {
      put(g, 0.96, 0.06, 0.76, WOOD, 0, 0.76, 0);
      put(g, 1, 0.02, 0.8, c, 0, 0.8, 0); // toalha de plástico
      for (let i = -2; i <= 2; i++)
        for (let j = -1; j <= 1; j++)
          put(g, 0.07, 0.006, 0.07, 0xf1ece0, i * 0.19, 0.815, j * 0.23);
      legs(g, 0.82, 0.62, 0.74, shade(WOOD, 0.8));
      for (const s of [-1, 1]) chair(g, s * 0.62, 0, (-s * Math.PI) / 2, shade(WOOD, 1.15));
      cyl(0.05, 0.07, 0.2, 0x6fb7e0, 0.2, 0.92, 0.1, g);
    },
  ],
  boteco: [
    0.7,
    0.7,
    (g, c) => {
      put(g, 0.66, 0.04, 0.66, c, 0, 0.72, 0);
      legs(g, 0.5, 0.5, 0.71, WHITE);
      for (const s of [-1, 1]) chair(g, s * 0.56, 0, (-s * Math.PI) / 2, c);
      cyl(0.035, 0.045, 0.22, 0x5a3a1a, 0.1, 0.85, 0.06, g);
      cyl(0.03, 0.025, 0.09, 0xd9d2b0, -0.12, 0.79, -0.05, g);
    },
  ],
  rack: [
    1.3,
    0.45,
    (g) => {
      put(g, 1.3, 0.42, 0.45, WOOD, 0, 0.27, 0);
      for (const a of [-0.42, 0, 0.42]) put(g, 0.38, 0.3, 0.02, shade(WOOD, 1.2), a, 0.27, 0.23);
      put(g, 0.92, 0.55, 0.06, 0x17181a, 0, 0.82, -0.05); // televisão
      put(g, 0.84, 0.47, 0.01, 0x26323a, 0, 0.82, -0.015);
      put(g, 0.2, 0.06, 0.16, 0x17181a, 0, 0.51, -0.05);
      put(g, 0.14, 0.18, 0.1, 0x8a3a2e, 0.54, 0.57, 0.04);
    },
  ],
  pia: [
    1.05,
    0.6,
    (g) => {
      put(g, 1.05, 0.82, 0.58, WHITE, 0, 0.41, 0);
      for (const a of [-0.27, 0.27]) put(g, 0.48, 0.64, 0.02, 0xcfcdc4, a, 0.4, 0.3);
      put(g, 1.1, 0.07, 0.62, 0x55514c, 0, 0.86, 0); // granito
      put(g, 0.46, 0.02, 0.36, STEEL, -0.2, 0.9, 0.03);
      put(g, 0.04, 0.26, 0.04, STEEL, -0.2, 1.02, -0.22);
      put(g, 0.04, 0.04, 0.18, STEEL, -0.2, 1.15, -0.15);
      put(g, 0.3, 0.14, 0.24, 0x3d6a8a, 0.3, 0.97, 0);
      put(g, 1.1, 0.5, 0.03, 0x9fbfc4, 0, 1.15, -0.32);
    },
  ],
  botijao: [
    0.34,
    0,
    (g) => {
      cyl(0.17, 0.17, 0.42, 0x8d9296, 0, 0.27, 0, g, 10);
      cyl(0.09, 0.17, 0.09, 0x8d9296, 0, 0.52, 0, g, 10);
      cyl(0.05, 0.05, 0.08, 0x3a3f44, 0, 0.6, 0, g);
    },
  ],
  ventilador: [
    0.4,
    0,
    (g) => {
      cyl(0.17, 0.2, 0.04, 0x26323a, 0, 0.02, 0, g, 9);
      put(g, 0.04, 1, 0.04, 0x26323a, 0, 0.52, 0);
      cyl(0.23, 0.23, 0.05, 0x8d9296, 0, 1.1, 0, g, 10).rotation.x = Math.PI / 2;
      cyl(0.06, 0.06, 0.09, 0x26323a, 0, 1.1, 0.02, g).rotation.x = Math.PI / 2;
    },
  ],
  tapete: [
    0,
    0,
    (g, c) => {
      put(g, 1.8, 0.012, 1.3, c, 0, 0.056, 0);
      put(g, 1.5, 0.012, 1, shade(c, 1.3), 0, 0.06, 0);
      put(g, 1.1, 0.012, 0.7, c, 0, 0.064, 0);
    },
  ],
  quadro: [
    0,
    0,
    (g, c) => {
      put(g, 0.62, 0.46, 0.04, WOOD, 0, 1.7, 0);
      put(g, 0.52, 0.36, 0.01, 0x9fc4d4, 0, 1.7, 0.025);
      put(g, 0.52, 0.14, 0.012, c, 0, 1.59, 0.028);
      put(g, 0.1, 0.1, 0.012, 0xe8c35a, 0.14, 1.77, 0.03);
    },
  ],
  relogio: [
    0,
    0,
    (g) => {
      cyl(0.2, 0.2, 0.05, 0x8a3a2e, 0, 2, 0, g, 12).rotation.x = Math.PI / 2;
      cyl(0.16, 0.16, 0.06, WHITE, 0, 2, 0, g, 12).rotation.x = Math.PI / 2;
      put(g, 0.02, 0.11, 0.01, 0x17181a, 0, 2.04, 0.035);
      put(g, 0.08, 0.02, 0.01, 0x17181a, 0.03, 2, 0.035);
    },
  ],
  calendario: [
    0,
    0,
    (g) => {
      put(g, 0.34, 0.46, 0.015, WHITE, 0, 1.6, 0);
      put(g, 0.34, 0.14, 0.018, 0xb03a2e, 0, 1.76, 0);
      for (let i = 0; i < 4; i++) put(g, 0.28, 0.012, 0.018, 0x55585c, 0, 1.6 - i * 0.07, 0);
    },
  ],
  caixa: [
    1.7,
    0.7,
    (g) => {
      put(g, 1.7, 0.9, 0.66, 0x8a3b2f, 0, 0.45, 0);
      put(g, 1.76, 0.06, 0.72, WHITE, 0, 0.93, 0);
      put(g, 0.6, 0.02, 0.45, 0x26323a, -0.4, 0.97, 0); // esteira
      put(g, 0.3, 0.12, 0.28, 0x3a3f44, 0.45, 1.02, 0);
      put(g, 0.28, 0.22, 0.04, 0x17181a, 0.45, 1.22, -0.08);
      put(g, 0.5, 0.18, 0.02, 0xe1cf9c, -0.3, 0.6, 0.34);
    },
  ],
  balcao: [
    1.9,
    0.6,
    (g, c) => {
      put(g, 1.9, 0.98, 0.55, c, 0, 0.49, 0);
      put(g, 1.98, 0.07, 0.64, shade(WOOD, 1.2), 0, 1.02, 0);
      for (let i = -2; i <= 2; i++) put(g, 0.02, 0.86, 0.02, shade(c, 0.7), i * 0.36, 0.47, 0.285);
      cyl(0.09, 0.09, 0.2, 0xbfe0ea, -0.6, 1.17, 0, g, 9);
      cyl(0.1, 0.1, 0.04, 0xb03a2e, -0.6, 1.29, 0, g, 9);
      put(g, 0.3, 0.14, 0.26, 0x3a3f44, 0.55, 1.12, 0);
    },
  ],
  hortifruti: [
    1.4,
    0.8,
    (g) => {
      legs(g, 1.3, 0.7, 0.55, WOOD);
      const box_ = new THREE.Group();
      box_.position.set(0, 0.66, 0);
      box_.rotation.x = 0.18;
      g.add(box_);
      put(box_, 1.4, 0.12, 0.8, shade(WOOD, 1.3), 0, 0, 0);
      [0xd8701e, 0x8fae3a, 0xb03a2e].forEach((c, k) => {
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++)
            if (speck(i, j, k) < 0.6)
              put(box_, 0.09, 0.09, 0.09, c, -0.56 + k * 0.45 + i * 0.09, 0.11, -0.27 + j * 0.17);
      });
    },
  ],
  freezer: [
    1.5,
    0.72,
    (g) => {
      put(g, 1.5, 0.82, 0.72, WHITE, 0, 0.45, 0);
      put(g, 1.52, 0.06, 0.74, STEEL, 0, 0.89, 0);
      put(g, 1.3, 0.02, 0.56, 0x9fc4d4, 0, 0.93, 0);
      put(g, 0.7, 0.3, 0.02, 0xb03a2e, 0, 0.5, 0.37);
    },
  ],
  fardos: [
    0.7,
    0.5,
    (g) => {
      for (const [x, y, c] of [
        [-0.17, 0.16, 0xd9d2b0],
        [0.17, 0.16, 0xc9a45c],
        [0, 0.45, 0xd9d2b0],
      ]) {
        put(g, 0.33, 0.28, 0.45, c, x, y, 0);
        put(g, 0.34, 0.09, 0.46, 0xb03a2e, x, y, 0);
      }
    },
  ],
  carteira: [
    0.6,
    0.55,
    (g) => {
      put(g, 0.62, 0.04, 0.45, 0xc9a45c, 0, 0.7, 0);
      legs(g, 0.52, 0.36, 0.68, 0x55595e);
      chair(g, 0, 0.45, Math.PI, 0x3d6a8a);
    },
  ],
  lousa: [
    0,
    0,
    (g) => {
      put(g, 3.4, 1.2, 0.05, WOOD, 0, 1.55, 0);
      put(g, 3.24, 1.06, 0.02, 0x274a38, 0, 1.55, 0.03);
      for (let i = 0; i < 4; i++)
        put(g, 0.6 + speck(i, 1, 2), 0.03, 0.01, 0xd8d8d0, -0.8 + i * 0.1, 1.88 - i * 0.2, 0.045);
    },
  ],
  escrivaninha: [
    1.2,
    0.65,
    (g) => {
      put(g, 1.2, 0.06, 0.62, WOOD, 0, 0.76, 0);
      put(g, 0.36, 0.7, 0.58, shade(WOOD, 0.85), 0.4, 0.37, 0);
      put(g, 0.06, 0.72, 0.58, shade(WOOD, 0.85), -0.56, 0.37, 0);
      put(g, 0.44, 0.3, 0.05, 0x17181a, -0.1, 1.02, -0.12);
      put(g, 0.3, 0.02, 0.22, WHITE, 0.3, 0.8, 0.1);
      chair(g, -0.15, -0.55, 0, 0x26323a);
    },
  ],
  banco: [
    1.4,
    0.45,
    (g) => {
      for (const a of [-0.46, 0, 0.46]) {
        put(g, 0.42, 0.05, 0.4, 0x3d6a8a, a, 0.45, 0);
        put(g, 0.42, 0.36, 0.05, 0x3d6a8a, a, 0.68, -0.2);
      }
      legs(g, 1.28, 0.3, 0.43, 0x55595e);
    },
  ],
  bancada: [
    1.7,
    0.7,
    (g) => {
      put(g, 1.7, 0.1, 0.7, shade(WOOD, 0.9), 0, 0.9, 0);
      legs(g, 1.56, 0.56, 0.86, 0x3a3f44);
      put(g, 0.3, 0.2, 0.2, 0xb03a2e, -0.55, 1.05, 0);
      put(g, 0.42, 0.04, 0.05, STEEL, 0, 0.97, 0.1);
      put(g, 0.16, 0.14, 0.16, 0x55595e, 0.5, 1.02, -0.1);
    },
  ],
  pneus: [
    0.7,
    0.7,
    (g) => {
      for (let i = 0; i < 3; i++) {
        cyl(0.34, 0.34, 0.22, 0x141517, i * 0.02, 0.11 + i * 0.23, 0, g, 11);
        cyl(0.15, 0.15, 0.23, 0x3a3f44, i * 0.02, 0.11 + i * 0.23, 0, g, 9);
      }
    },
  ],
  tanque: [
    0.75,
    0.6,
    (g) => {
      legs(g, 0.6, 0.45, 0.6, 0x9a9384);
      put(g, 0.75, 0.3, 0.6, 0xc9c5b8, 0, 0.74, 0);
      put(g, 0.6, 0.02, 0.45, 0x6f8c96, 0, 0.9, 0);
      put(g, 0.04, 0.3, 0.04, STEEL, 0, 1.02, -0.25);
    },
  ],
  varal: [
    0,
    0,
    (g) => {
      for (const a of [-1.2, 1.2]) put(g, 0.07, 1.9, 0.07, 0x6e7276, a, 0.95, 0);
      for (const b of [-0.2, 0.2]) put(g, 2.4, 0.012, 0.012, 0xd8d8d0, 0, 1.8, b);
      [0x8a3a2e, 0xe4e2da, 0x3d6a8a, 0xc9a45c].forEach((c, i) =>
        put(
          g,
          0.36,
          0.46 + (i % 2) * 0.16,
          0.02,
          c,
          -0.78 + i * 0.52,
          1.55 - (i % 2) * 0.08,
          i % 2 ? 0.2 : -0.2,
        ),
      );
    },
  ],
  sanitario: [
    0.45,
    0.6,
    (g) => {
      put(g, 0.3, 0.3, 0.34, WHITE, 0, 0.15, 0.04);
      put(g, 0.42, 0.14, 0.48, WHITE, 0, 0.37, 0.06);
      put(g, 0.44, 0.04, 0.5, 0xf4f2ea, 0, 0.45, 0.06);
      put(g, 0.44, 0.4, 0.18, WHITE, 0, 0.62, -0.26);
      put(g, 0.08, 0.02, 0.05, STEEL, 0, 0.84, -0.26);
      cyl(0.07, 0.07, 0.11, 0xf1ede2, 0.34, 0.62, -0.28, g, 9).rotation.z = QUARTER;
    },
  ],
  lavatorio: [
    0.55,
    0.42,
    (g) => {
      put(g, 0.14, 0.7, 0.14, WHITE, 0, 0.35, -0.06);
      put(g, 0.54, 0.14, 0.4, WHITE, 0, 0.77, 0);
      put(g, 0.38, 0.02, 0.26, 0x9fc4d4, 0, 0.85, 0.02);
      put(g, 0.04, 0.14, 0.04, STEEL, 0, 0.92, -0.15);
      put(g, 0.46, 0.6, 0.03, WOOD, 0, 1.45, -0.19);
      put(g, 0.4, 0.54, 0.02, 0xbfd4dc, 0, 1.45, -0.17);
    },
  ],
  chuveiro: [
    0,
    0,
    (g) => {
      put(g, 0.95, 0.04, 0.95, 0xc3c8cc, 0, 0.08, 0);
      cyl(0.06, 0.06, 0.02, 0x55595e, 0, 0.11, 0, g, 8);
      put(g, 0.04, 0.04, 0.4, STEEL, 0.25, 2.1, 0.3);
      cyl(0.1, 0.13, 0.08, 0xe4e2da, 0.25, 2.04, 0.12, g, 9);
      put(g, 0.03, 0.03, 1, 0x55595e, -0.47, 2, 0);
      for (let i = 0; i < 4; i++)
        put(g, 0.03, 1.5, 0.13, i % 2 ? 0x6fa8b8 : 0x8cc0cc, -0.47, 1.22, -0.42 + i * 0.13);
    },
  ],
  vaso: [
    0.36,
    0,
    (g) => {
      cyl(0.18, 0.13, 0.3, 0xa85c38, 0, 0.15, 0, g, 9);
      for (let i = 0; i < 6; i++)
        put(g, 0.07, 0.5, 0.02, 0x3f6e2e, Math.sin(i) * 0.08, 0.5, Math.cos(i) * 0.08).rotation.set(
          Math.cos(i) * 0.5,
          0,
          -Math.sin(i) * 0.5,
        );
    },
  ],
};

function decor(type, x, z, face = 0, color = 0x8a3a4a) {
  const [w, d, draw_] = DECOR[type],
    g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = face;
  draw_(g, color);
  // um grupo por casa: menos desenho por quadro
  const n = houseAt(x, z);
  const key = n >= 0 ? n : chunkKey(x, z); // fora de casa, um por bloco
  (decorGroups[key] || (decorGroups[key] = new THREE.Group())).add(g);
  if (!d) return;
  if (type == 'pia') fixtures.push({ fix: 'tap', x, z });
  const turned = Math.abs(Math.sin(face)) > 0.5;
  solid({
    decor: type,
    x,
    z,
    hw: (turned ? d : w) / 2 - 0.04,
    hd: (turned ? w : d) / 2 - 0.04,
    sight: true,
  });
}

const QUARTER = Math.PI / 2;
let decorGroups = {};
function decorate() {
  decorGroups = {};
  placeDecor();
  for (const g of Object.values(decorGroups)) S.add(bake(g));
}
function placeDecor() {
  for (const d of homeDecor) decor(...d);
  /* quintais */
  decor('varal', -14, -3);
  decor('vaso', -8.5, -5);
  decor('tanque', 17.3, -9);
  decor('vaso', 11.6, 6.3);
  /* mercadinho */
  decor('caixa', -27.4, -21.9);
  decor('hortifruti', -20.3, -22.4, -QUARTER);
  decor('freezer', -20.4, -24.9, -QUARTER);
  decor('fardos', -29, -25.6, QUARTER);
  decor('fardos', -28.9, -23.2, QUARTER);
  decor('calendario', -29.48, -21.6, QUARTER);
  /* drogaria */
  decor('balcao', 24.7, -24.8, 0, 0xd8d8d0);
  decor('banco', 20.85, -24, QUARTER);
  decor('relogio', 26.48, -25, -QUARTER);
  /* delegacia */
  decor('escrivaninha', 20.2, 23.6, Math.PI);
  decor('escrivaninha', 23.8, 23.6, Math.PI);
  decor('banco', 18.85, 21.9, QUARTER);
  decor('calendario', 26.48, 25, -QUARTER);
  decor('relogio', 24.5, 27.48, Math.PI);
  /* posto */
  decor('balcao', 39.6, -8.1, -QUARTER, 0x7a5a22);
  decor('fardos', 34.9, -11);
  /* escola */
  for (const x of [-43, -41.6, -37, -35.6]) for (const z of [-13.4, -11.6]) decor('carteira', x, z);
  decor('lousa', -39.5, -17.48);
  decor('relogio', -33.52, -12, -QUARTER);
  /* oficina */
  decor('bancada', -37.1, 12.6, -QUARTER);
  decor('pneus', -44, 14.6);
  decor('pneus', -37.2, 14.6);
  decor('calendario', -44.48, 13.5, QUARTER);
  /* galpão */
  decor('pneus', -12, 9.2);
}

/* móveis novos entram sempre depois de todos os outros, pra não mudar a ordem do save */
function extraFurniture() {
  furniture('prateleira', -26, -24, 0);
  furniture('prateleira', -23, -24, 0);
  furniture('prateleira', -22, -24, 0);
}
