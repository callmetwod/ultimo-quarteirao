'use strict';
// Casas de quatro cômodos. A planta é desenhada em coordenadas da casa (u ao longo da fachada,
// v da porta da frente pro fundo) e depois virada e espelhada, o que já dá várias casas diferentes

const HOME_W = 12,
  HOME_D = 10;
/* sala na frente e cozinha no fundo nas duas; muda onde ficam quarto e banheiro */
const PLANS = {
  // quarto no fundo, banheiro do lado da sala
  A: {
    split: 7,
    backSplit: 5,
    inner: { '2,5': 1, '6,5': 1, '7,2': 0 }, // célula: 1 = começa aberta
    windows: ['1,0', '6,0', '9,0', '2,9', '8,9', '0,3', '0,7', '11,7'],
    bath: [7, 11, 0, 5],
    kitchen: [0, 5, 5, 9],
    stuff: [
      ['f', 'geladeira', 1, 8, 'F'],
      ['stove', 2.1, 8.1, 'F'],
      ['f', 'cozinha', 3.2, 8.05, 'F'],
      ['d', 'pia', 4.3, 8.15, 'F'],
      ['d', 'mesa', 3.6, 6.4, 'F'],
      ['f', 'roupa', 7, 8, 'F'],
      ['d', 'cama', 9.4, 7.4, 'F'],
      ['f', 'comoda', 10, 5.55, 'B'],
      ['f', 'banheiro', 10, 3.4, 'L'],
      ['d', 'lavatorio', 10.15, 2.1, 'L'],
      ['d', 'sanitario', 9.1, 0.95, 'B'],
      ['d', 'chuveiro', 9.9, 4.3, 'F'],
      ['f', 'sofa', 1.05, 2.3, 'R'],
      ['d', 'rack', 6.55, 3.4, 'L'],
      ['d', 'tapete', 3.6, 2.5, 'R'],
      ['f', 'estante', 0.95, 4.4, 'F'],
      ['d', 'ventilador', 6.2, 0.9, 'L'],
      ['d', 'quadro', 0.56, 1.5, 'R'],
      ['d', 'relogio', 4, 4.82, 'F'],
    ],
  },
  // suíte: quarto do lado da sala, banheiro por dentro dele
  B: {
    split: 7,
    backSplit: 7,
    inner: { '2,5': 1, '7,2': 1, '9,5': 0 },
    windows: ['1,0', '6,0', '9,0', '2,9', '9,9', '0,3', '0,7', '11,3'],
    bath: [7, 11, 5, 9],
    kitchen: [0, 7, 5, 9],
    stuff: [
      ['f', 'geladeira', 1, 8, 'F'],
      ['stove', 2.1, 8.1, 'F'],
      ['f', 'cozinha', 3.2, 8.05, 'F'],
      ['d', 'pia', 4.4, 8.15, 'F'],
      ['d', 'mesa', 5.3, 6.5, 'F'],
      ['f', 'roupa', 10, 4.4, 'F'],
      ['d', 'cama', 9.4, 1.5, 'L'],
      ['f', 'comoda', 7.9, 4.4, 'F'],
      ['f', 'banheiro', 7.9, 8.05, 'F'],
      ['d', 'lavatorio', 10.15, 6, 'L'],
      ['d', 'sanitario', 10.05, 7.1, 'L'],
      ['d', 'chuveiro', 9.9, 8.1, 'F'],
      ['f', 'sofa', 1.05, 2.3, 'R'],
      ['d', 'rack', 6.55, 3.7, 'L'],
      ['d', 'tapete', 3.6, 2.5, 'R'],
      ['f', 'estante', 0.95, 4.4, 'F'],
      ['d', 'ventilador', 6.2, 0.9, 'L'],
      ['d', 'quadro', 0.56, 1.5, 'R'],
      ['d', 'relogio', 4, 4.82, 'F'],
    ],
  },
};

let homeDecor = []; // o cenário entra depois, junto com o resto
const BEDS = [0x8a3a4a, 0x3d5a80, 0x3d7a5a, 0x8a6a2e];

/* x0, z0 = canto da casa; front = lado da porta ('n' ou 's') */
function home(x0, z0, col, front, plan, mirror, style = 'plaster') {
  const P_ = PLANS[plan],
    W = HOME_W - 1,
    D_ = HOME_D - 1,
    X = (u) => (mirror ? x0 + W - u : x0 + u),
    Z = (v) => (front == 'n' ? z0 + v : z0 + D_ - v),
    face = (f) => {
      const du = f == 'R' ? 1 : f == 'L' ? -1 : 0,
        dv = f == 'B' ? 1 : f == 'F' ? -1 : 0;
      return Math.atan2(du * (mirror ? -1 : 1), dv * (front == 'n' ? 1 : -1));
    },
    key = (u, v) => X(u) - x0 + ',' + (Z(v) - z0),
    n = houseAt(x0, z0),
    paint = PAINT[n % PAINT.length];
  // fachada, janelas e, no fundo, o azulejo da cozinha
  house(
    x0,
    z0,
    HOME_W,
    HOME_D,
    col,
    [key(4, 0)],
    P_.windows.map((s) => key(...s.split(',').map(Number))),
    style,
    n % 2 ? 'ceramica' : 'claro',
  );

  /* paredes de dentro: finas, no meio da célula */
  const cells = new Set();
  for (let u = 1; u < W; u++) cells.add(u + ',5');
  for (let v = 1; v < 5; v++) cells.add(P_.split + ',' + v);
  for (let v = 6; v < D_; v++) cells.add(P_.backSplit + ',' + v);
  const shell = new THREE.Group(),
    edge = (u, v) => u <= 0 || v <= 0 || u >= W || v >= D_;
  for (const k of cells) {
    const [u, v] = k.split(',').map(Number),
      x = X(u),
      z = Z(v),
      door = P_.inner[k];
    // pra onde a parede continua
    const arms = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].filter(([du, dv]) => cells.has(u + du + ',' + (v + dv)) || edge(u + du, v + dv));
    if (door != null) {
      const along = arms.some(([du]) => du);
      opening(x, z, along, 'door', col, 0, false, 0, false, paint);
      const o = doors[doors.length - 1];
      o.open = !!door;
      o.leaf.rotation.y = doorAngle(o);
      continue;
    }
    for (const [du, dv] of arms) {
      // encosta na parede de fora ou chega até o meio do vizinho
      const len = 0.5 + 0.07,
        wx = du * (mirror ? -1 : 1),
        wz = dv * (front == 'n' ? 1 : -1),
        cx = x + wx * (len / 2 - 0.07),
        cz = z + wz * (len / 2 - 0.07),
        w = wx ? len : 0.14,
        d = wz ? len : 0.14;
      put(shell, w, WH, d, paint, cx, WH / 2, cz);
      put(shell, w + 0.02, 0.12, d + 0.02, shade(paint, 0.55), cx, 0.06, cz);
    }
    const hor = arms.some(([du]) => du),
      ver = arms.some(([, dv]) => dv);
    if (hor) aabb(x, z, 1, 0.14, { wall: true, thin: true });
    if (ver) aabb(x, z, 0.14, 1, { wall: true, thin: true });
  }
  /* piso e azulejo do banheiro e da cozinha */
  const patch = ([a, b, c, d], floorA, floorB, wall, high) => {
    const xa = Math.min(X(a), X(b)),
      xb = Math.max(X(a), X(b)),
      za = Math.min(Z(c), Z(d)),
      zb = Math.max(Z(c), Z(d));
    for (let x = xa + 0.25; x < xb; x += 0.5)
      for (let z = za + 0.25; z < zb; z += 0.5)
        put(
          shell,
          0.48,
          0.02,
          0.48,
          ((x * 2 + z * 2) | 0) % 2 ? floorA : floorB,
          x,
          0.056,
          z,
        ).castShadow = false;
    if (!wall) return;
    // meia parede azulejada em volta, pulando as portas
    for (const [vert, at, from, to] of [
      [true, xa, za, zb],
      [true, xb, za, zb],
      [false, za, xa, xb],
      [false, zb, xa, xb],
    ]) {
      const outer = vert ? at <= x0 || at >= x0 + W : at <= z0 || at >= z0 + D_,
        inward = vert ? (at == xa ? 1 : -1) : at == za ? 1 : -1,
        off = at + inward * (outer ? 0.525 : 0.085);
      for (let p = from + 1; p < to; p++) {
        const [cx, cz] = vert ? [at, p] : [p, at];
        if (doors.some((o) => o.x == cx && o.z == cz)) continue;
        for (let r = 0; r < 4; r++)
          put(
            shell,
            vert ? 0.014 : 0.96,
            high / 4 - 0.02,
            vert ? 0.96 : 0.014,
            r % 2 ? wall : shade(wall, 1.1),
            vert ? off : p,
            0.14 + (r + 0.5) * (high / 4),
            vert ? p : off,
          ).castShadow = false;
      }
    }
  };
  patch(P_.bath, 0xd5d8d4, 0x9fb8bc, [0xa8c8cc, 0xc8b8cc, 0xb8ccb0][n % 3], 1.5);
  patch(P_.kitchen, 0xb5825a, 0xa5744f, 0xd8d4c4, 0.72);
  // lâmpada em cada cômodo
  for (const [u, v] of [
    [3.5, 2.5],
    [2.5, 7],
    [8.8, 2.5],
    [8.8, 7],
  ]) {
    put(shell, 0.02, 0.2, 0.02, 0x2a2d31, X(u), WH - 0.14, Z(v));
    put(shell, 0.13, 0.13, 0.13, 0xf2e6b0, X(u), WH - 0.29, Z(v));
  }
  bake(shell);
  S.add(shell);

  /* móveis e enfeites */
  for (const item of P_.stuff) {
    const [t, a, b, c, d] = item;
    if (t == 'stove') stove(X(a), Z(b), face(c));
    else if (t == 'f') furniture(a, X(b), Z(c), face(d), n == 0 ? MUST[a] : undefined);
    else
      homeDecor.push([
        a,
        X(b),
        Z(c),
        face(d),
        a == 'quadro' ? 0x5a8a3a : BEDS[(n + 1) % BEDS.length],
      ]);
  }
}
// o abrigo sempre começa com o básico
const MUST = {
  geladeira: ['agua'],
  cozinha: ['isqueiro', 'arroz'],
  roupa: ['escolar'],
  comoda: ['lencol'],
};
