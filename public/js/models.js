'use strict';
// Peças dos modelos low poly: junção de malhas, armas e itens de mão

// sem passar de 1: canal estourado vaza pro vizinho e a parede clara vira azul
const shade = (c, f) => {
  const k = new THREE.Color(c).multiplyScalar(f);
  k.setRGB(Math.min(1, k.r), Math.min(1, k.g), Math.min(1, k.b));
  return k.getHex();
};
const VMAT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  roughness: 0.95,
});

/* junta as caixas de uma peça numa malha só (menos desenho por quadro no celular).
   Não entra em juntas do boneco nem no que foi marcado com userData.keep */
function bake(root) {
  const pos = [],
    nor = [],
    col = [],
    index = [],
    gone = [];
  const walk = (o, m) => {
    for (const c of o.children) {
      if (c.userData.joint || c.userData.keep) continue;
      c.updateMatrix();
      const cm = m.clone().multiply(c.matrix);
      if (c.isMesh) {
        const g = c.geometry.clone();
        g.applyMatrix4(cm);
        const p = g.attributes.position,
          n = g.attributes.normal,
          k = c.material.color,
          rgb = [k.r, k.g, k.b].map((v) => Math.round(v * 255)),
          seen = new Map(), // vértices repetidos da mesma peça viram um só
          count = g.index ? g.index.count : p.count;
        for (let i = 0; i < count; i++) {
          const v = g.index ? g.index.getX(i) : i,
            id = p.getX(v).toFixed(4) + ',' + p.getY(v).toFixed(4) + ',' + p.getZ(v).toFixed(4);
          let at = seen.get(id);
          if (at === undefined) {
            seen.set(id, (at = pos.length / 3));
            pos.push(p.getX(v), p.getY(v), p.getZ(v));
            nor.push(n.getX(v) * 127, n.getY(v) * 127, n.getZ(v) * 127);
            col.push(...rgb);
          }
          index.push(at);
        }
        g.dispose();
        c.geometry.dispose();
      }
      walk(c, cm);
      gone.push(c);
    }
  };
  walk(root, new THREE.Matrix4());
  gone.forEach((c) => c.parent && c.parent.remove(c));
  if (!pos.length) return root;
  // formato enxuto: o mapa inteiro precisa caber na memória do celular.
  // A luz é chapada (flatShading), então a normal de um vértice só serve de enfeite
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 3, true));
  g.setIndex(
    pos.length / 3 < 65536
      ? new THREE.Uint16BufferAttribute(index, 1)
      : new THREE.Uint32BufferAttribute(index, 1),
  );
  const mesh = new THREE.Mesh(g, VMAT);
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  return root;
}

/* forma de anéis empilhados: [altura, largura, fundo, z, x] */
function loft(rings, n, e, c, p, x = 0, y = 0, z = 0) {
  const v = [],
    f = (t) => Math.sign(t) * Math.pow(Math.abs(t), 2 / e),
    pt = (r, i) => {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      return [
        (r[4] || 0) + (f(Math.cos(a)) * r[1]) / 2,
        r[0],
        (r[3] || 0) + (f(Math.sin(a)) * r[2]) / 2,
      ];
    };
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const a = pt(rings[k], i),
        b = pt(rings[k], i + 1),
        cc = pt(rings[k + 1], i + 1),
        d = pt(rings[k + 1], i);
      v.push(...a, ...cc, ...b, ...a, ...d, ...cc);
    }
  for (const [r, up] of [
    [rings[0], false],
    [rings[rings.length - 1], true],
  ]) {
    const m = [r[4] || 0, r[0], r[3] || 0];
    for (let i = 0; i < n; i++) {
      const a = pt(r, i),
        b = pt(r, i + 1);
      up ? v.push(...m, ...b, ...a) : v.push(...m, ...a, ...b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  const me = new THREE.Mesh(g, mat(c));
  me.position.set(x, y, z);
  me.castShadow = true;
  p.add(me);
  return me;
}

/* armas: brancas com o cabo em +y (pegada na origem) e lâmina em +z;
   de fogo com o cano em +z (cabo na origem) */
const TOOLS = {
  machado(g) {
    const a = new THREE.Group();
    a.position.y = -0.11;
    g.add(a);
    loft(
      [
        [0, 0.058, 0.071],
        [0.05, 0.044, 0.055],
        [0.55, 0.041, 0.053, 0.012],
        [0.72, 0.048, 0.06],
      ],
      8,
      5,
      0x8a5a33,
      a,
    );
    loft(
      [
        [0, 0.053, 0.067],
        [0.2, 0.048, 0.062, 0.004],
      ],
      8,
      5,
      0x2b2b28,
      a,
    );
    loft(
      [
        [0.57, 0.058, 0.104, 0.035],
        [0.69, 0.058, 0.104, 0.035],
      ],
      4,
      6,
      D.machado.c,
      a,
    );
    loft(
      [
        [0.53, 0.02, 0.07, 0.196],
        [0.63, 0.053, 0.115, 0.104],
        [0.73, 0.02, 0.07, 0.196],
      ],
      4,
      6,
      0xc3c8cc,
      a,
    );
    box(0.046, 0.07, 0.07, 0x6c7176, 0, 0.63, -0.04, a);
  },
  faca(g) {
    box(0.04, 0.14, 0.05, 0x2a2a2a, 0, 0, 0, g);
    box(0.05, 0.02, 0.085, 0x6c7176, 0, 0.08, 0, g);
    box(0.014, 0.19, 0.06, D.faca.c, 0, 0.18, 0, g);
    box(0.012, 0.06, 0.035, D.faca.c, 0, 0.3, -0.012, g);
  },
  martelo(g) {
    box(0.04, 0.4, 0.045, D.martelo.c, 0, 0.11, 0, g);
    box(0.048, 0.13, 0.053, 0x2b2b28, 0, -0.025, 0, g);
    box(0.072, 0.08, 0.13, 0x777d82, 0, 0.31, 0.015, g);
    box(0.082, 0.09, 0.04, 0x9aa0a5, 0, 0.31, 0.09, g);
    box(0.03, 0.05, 0.08, 0x777d82, 0, 0.33, -0.08, g);
  },
  taco(g) {
    loft(
      [
        [-0.11, 0.06, 0.06],
        [-0.08, 0.04, 0.04],
        [0.2, 0.045, 0.045],
        [0.5, 0.095, 0.095],
        [0.68, 0.085, 0.085],
      ],
      8,
      2.4,
      D.taco.c,
      g,
    );
    loft(
      [
        [-0.07, 0.047, 0.047],
        [0.09, 0.048, 0.048],
      ],
      8,
      2.4,
      0x3a2c22,
      g,
    );
  },
  pedecabra(g) {
    box(0.038, 0.66, 0.042, D.pedecabra.c, 0, 0.17, 0, g);
    box(0.036, 0.046, 0.11, D.pedecabra.c, 0, 0.5, 0.04, g);
    box(0.034, 0.075, 0.036, 0x5a5f63, 0, 0.465, 0.1, g);
    box(0.036, 0.08, 0.02, 0x5a5f63, 0, -0.18, 0.018, g).rotation.x = -0.35;
  },
  pistola(g) {
    const a = new THREE.Group();
    a.position.set(0, 0.06, 0.065);
    g.add(a);
    box(0.05, 0.065, 0.27, 0x2e3236, 0, 0.04, 0.03, a);
    box(0.038, 0.022, 0.2, 0x4a5056, 0, 0.085, 0.04, a);
    loft(
      [
        [-0.14, 0.05, 0.075, -0.085],
        [0.02, 0.048, 0.085, -0.045],
      ],
      8,
      5,
      0x4b3526,
      a,
    );
    box(0.012, 0.012, 0.08, 0x2e3236, 0, -0.035, 0.01, a);
    box(0.012, 0.04, 0.012, 0x2e3236, 0, -0.015, 0.052, a);
    box(0.02, 0.02, 0.02, 0x17181a, 0, 0.102, 0.15, a);
  },
  espingarda(g) {
    box(0.07, 0.085, 0.22, 0x3a3f44, 0, 0.06, 0.08, g);
    for (const d of [-1, 1]) box(0.033, 0.036, 0.46, 0x2e3236, d * 0.018, 0.084, 0.42, g);
    box(0.066, 0.05, 0.2, 0x6d4a2c, 0, 0.038, 0.31, g);
    box(0.052, 0.13, 0.065, 0x6d4a2c, 0, -0.01, -0.005, g).rotation.x = 0.45;
    box(0.056, 0.085, 0.2, 0x6d4a2c, 0, 0.012, -0.14, g).rotation.x = -0.25;
    box(0.06, 0.13, 0.1, 0x5a3c24, 0, -0.035, -0.26, g);
    box(0.012, 0.05, 0.012, 0x2e3236, 0, 0.005, 0.06, g);
  },
};

/* mochila: base de 46 cm de largura, encostada no lado +z das costas quando girada */
function packModel(c, p) {
  const g = new THREE.Group(),
    t = 1.16;
  p.add(g);
  loft(
    [
      [0, 0.34 * t, 0.17 * t],
      [0.07, 0.4 * t, 0.24 * t],
      [0.4, 0.37 * t, 0.21 * t],
      [0.48, 0.24 * t, 0.13 * t],
    ],
    8,
    5,
    c,
    g,
  );
  loft(
    [
      [0.05, 0.27 * t, 0.08],
      [0.2, 0.27 * t, 0.08],
    ],
    8,
    5,
    shade(c, 0.78),
    g,
    0,
    0,
    0.13 * t,
  );
  loft(
    [
      [0.3, 0.3 * t, 0.07],
      [0.44, 0.26 * t, 0.06],
    ],
    8,
    5,
    shade(c, 1.18),
    g,
    0,
    0,
    0.1 * t,
  );
  for (const d of [-1, 1]) box(0.035, 0.3, 0.025, 0x2c241a, d * 0.1 * t, 0.24, 0.135 * t, g);
  loft(
    [
      [-0.2 * t, 0.12, 0.12],
      [0.2 * t, 0.12, 0.12],
    ],
    8,
    2,
    0x8a6a45,
    g,
    0,
    0.53,
    0,
  ).rotation.z = Math.PI / 2;
  return g;
}
function canModel(c, p) {
  loft(
    [
      [0, 0.13, 0.13],
      [0.015, 0.14, 0.14],
      [0.17, 0.14, 0.14],
      [0.185, 0.13, 0.13],
    ],
    11,
    2,
    0xb9bfc2,
    p,
  );
  loft(
    [
      [0.035, 0.146, 0.146],
      [0.14, 0.146, 0.146],
    ],
    11,
    2,
    c,
    p,
  );
  loft(
    [
      [0.07, 0.149, 0.149],
      [0.105, 0.149, 0.149],
    ],
    11,
    2,
    0xe1cf9c,
    p,
  );
}
function bottleModel(c, p) {
  loft(
    [
      [0, 0.11, 0.11],
      [0.025, 0.13, 0.13],
      [0.2, 0.13, 0.13],
      [0.27, 0.055, 0.055],
      [0.31, 0.055, 0.055],
    ],
    10,
    2,
    c,
    p,
  );
  loft(
    [
      [0.31, 0.065, 0.065],
      [0.35, 0.065, 0.065],
    ],
    10,
    2,
    0x2a5f8a,
    p,
  );
  loft(
    [
      [0.08, 0.136, 0.136],
      [0.16, 0.136, 0.136],
    ],
    10,
    2,
    0xe8e4da,
    p,
  );
}

/* cada coisa solta com a sua cara (no chão, no móvel e no ícone) */
const ITEM_MODELS = (() => {
  const b = (g, w, h, d, c, x = 0, y = 0, z = 0) => box(w, h, d, c, x, y, z, g);
  const shirt = (g, c, long) => {
    b(g, 0.3, 0.05, 0.36, c, 0, 0.03, 0);
    for (const s of [-1, 1])
      b(
        g,
        long ? 0.09 : 0.1,
        0.045,
        long ? 0.34 : 0.14,
        shade(c, 0.85),
        s * 0.2,
        0.03,
        long ? -0.01 : -0.11,
      ).rotation.y = s * 0.28;
    b(g, 0.12, 0.056, 0.05, shade(c, 0.6), 0, 0.032, -0.17);
  };
  const pants = (g, c, pockets) => {
    b(g, 0.3, 0.05, 0.12, c, 0, 0.03, -0.14);
    for (const s of [-1, 1]) {
      b(g, 0.13, 0.05, 0.34, c, s * 0.085, 0.03, 0.08).rotation.y = s * 0.05;
      if (pockets) b(g, 0.09, 0.02, 0.11, shade(c, 1.3), s * 0.1, 0.065, 0.06);
    }
    b(g, 0.31, 0.056, 0.035, 0x3a2a1c, 0, 0.032, -0.19);
    b(g, 0.04, 0.062, 0.03, 0xc9a45c, 0, 0.033, -0.19);
  };
  const bowl = (g, c, beans) => {
    cyl(0.17, 0.11, 0.1, 0xd8d0b8, 0, 0.05, 0, g, 10);
    cyl(0.15, 0.15, 0.03, c, 0, 0.11, 0, g, 10);
    for (let i = 0; i < 9; i++)
      b(
        g,
        0.035,
        0.03,
        0.025,
        shade(c, beans ? 1.35 : 0.9),
        Math.sin(i * 2.4) * 0.09,
        0.13,
        Math.cos(i * 2.4) * 0.09,
      ).rotation.y = i;
  };
  return {
    jaqueta(g) {
      shirt(g, 0x5a3a28, true);
      b(g, 0.02, 0.062, 0.34, 0xc9ced2, 0, 0.033, 0.01);
      for (const s of [-1, 1])
        b(g, 0.1, 0.062, 0.05, 0x7a5238, s * 0.07, 0.033, -0.12).rotation.y = s * 0.6;
    },
    moletom(g) {
      shirt(g, D.moletom.c, true);
      b(g, 0.2, 0.055, 0.12, shade(D.moletom.c, 1.25), 0, 0.035, -0.2);
      b(g, 0.18, 0.062, 0.1, shade(D.moletom.c, 0.8), 0, 0.033, 0.09);
    },
    jeans: (g) => pants(g, 0x3d5a80),
    cargo: (g) => pants(g, 0x66704a, true),
    luvas(g) {
      for (const s of [-1, 1]) {
        const x = s * 0.1;
        b(g, 0.13, 0.06, 0.14, D.luvas.c, x, 0.04, 0.02);
        for (let i = -1.5; i <= 1.5; i++)
          b(g, 0.026, 0.05, 0.1, D.luvas.c, x + i * 0.032, 0.04, -0.09);
        b(g, 0.04, 0.05, 0.09, shade(D.luvas.c, 0.85), x - s * 0.08, 0.04, -0.01).rotation.y =
          -s * 0.6;
        b(g, 0.14, 0.07, 0.05, 0x2b2019, x, 0.04, 0.11);
      }
    },
    pregos(g) {
      b(g, 0.26, 0.11, 0.18, 0xa8875a, 0, 0.055, 0);
      b(g, 0.2, 0.012, 0.13, 0x3a3128, 0, 0.114, 0);
      b(g, 0.262, 0.04, 0.182, 0xb0302a, 0, 0.055, 0);
      for (let i = 0; i < 6; i++) {
        const x = -0.075 + i * 0.03,
          z = Math.sin(i * 2) * 0.04;
        b(g, 0.012, 0.1, 0.012, 0xd8dde0, x, 0.15, z).rotation.z = Math.sin(i * 3) * 0.3;
        b(g, 0.028, 0.012, 0.028, 0xd8dde0, x - Math.sin(i * 3) * 0.015, 0.2, z);
      }
      for (const [x, z, r] of [
        [0.19, 0.08, 0.5],
        [0.2, -0.03, 1.9],
      ]) {
        const n = new THREE.Group();
        n.position.set(x, 0.01, z);
        n.rotation.y = r;
        g.add(n);
        b(n, 0.14, 0.014, 0.014, 0xd8dde0);
        b(n, 0.014, 0.014, 0.034, 0xd8dde0, -0.07);
      }
    },
    lencol(g) {
      for (let i = 0; i < 3; i++)
        b(
          g,
          0.36 - i * 0.015,
          0.045,
          0.28 - i * 0.01,
          i % 2 ? 0xd8d4c6 : 0xf1ede2,
          i * 0.006,
          0.025 + i * 0.048,
          0,
        );
      for (const x of [-0.08, 0.02]) b(g, 0.035, 0.006, 0.28, 0x4a7aa8, x, 0.148, 0);
      b(g, 0.35, 0.02, 0.012, 0x4a7aa8, 0, 0.074, 0.14);
    },
    atadura(g) {
      const r = cyl(0.08, 0.08, 0.11, 0xf1ede2, -0.02, 0.08, 0, g, 12);
      r.rotation.x = Math.PI / 2;
      cyl(0.03, 0.03, 0.115, 0x9a9384, -0.02, 0.08, 0, g, 8).rotation.x = Math.PI / 2;
      b(g, 0.16, 0.008, 0.11, 0xe4ded0, 0.09, 0.006, 0);
      b(g, 0.02, 0.012, 0.112, 0xb03a2e, 0.14, 0.008, 0);
    },
    kit(g) {
      b(g, 0.34, 0.14, 0.24, 0xc23b32, 0, 0.07, 0);
      b(g, 0.345, 0.012, 0.245, 0x7a241f, 0, 0.09, 0);
      b(g, 0.13, 0.012, 0.045, 0xffffff, 0, 0.147, 0);
      b(g, 0.045, 0.012, 0.13, 0xffffff, 0, 0.148, 0);
      b(g, 0.1, 0.03, 0.02, 0x3a3f44, 0, 0.11, 0.13);
    },
    arroz(g) {
      b(g, 0.2, 0.26, 0.09, 0xe9e4d4, 0, 0.13, 0);
      b(g, 0.21, 0.09, 0.095, 0xb03a2e, 0, 0.14, 0);
      b(g, 0.1, 0.05, 0.1, 0xf4f0e2, 0, 0.14, 0);
      b(g, 0.17, 0.05, 0.05, 0xd8d2c0, 0, 0.28, 0);
    },
    arrozc: (g) => bowl(g, 0xf4f0e2),
    feijaoq: (g) => bowl(g, 0x6b3b2a, true),
    prato(g) {
      cyl(0.2, 0.16, 0.035, 0xf1ede2, 0, 0.02, 0, g, 14);
      cyl(0.09, 0.1, 0.06, 0xf8f4e6, -0.06, 0.06, -0.01, g, 9);
      cyl(0.085, 0.095, 0.045, 0x6b3b2a, 0.07, 0.052, 0.02, g, 9);
      b(g, 0.07, 0.02, 0.05, 0xd8a43a, 0, 0.06, 0.11);
      for (let i = 0; i < 4; i++) b(g, 0.025, 0.02, 0.025, 0x4f8a34, -0.03 + i * 0.03, 0.06, -0.11);
    },
    marmita(g) {
      b(g, 0.3, 0.09, 0.2, 0xc3c8cc, 0, 0.045, 0);
      b(g, 0.33, 0.02, 0.23, 0xe0e4e6, 0, 0.1, 0);
      b(g, 0.2, 0.012, 0.12, 0xd9d2b0, 0, 0.115, 0);
      b(g, 0.02, 0.016, 0.24, 0xc9a227, 0.08, 0.115, 0);
    },
    barra(g) {
      b(g, 0.26, 0.04, 0.09, D.barra.c, 0, 0.022, 0);
      b(g, 0.09, 0.045, 0.092, 0x7a3a24, 0, 0.022, 0);
      for (const s of [-1, 1]) b(g, 0.025, 0.012, 0.09, 0xd8dde0, s * 0.14, 0.022, 0);
    },
    isqueiro(g) {
      b(g, 0.09, 0.15, 0.045, D.isqueiro.c, 0, 0.075, 0);
      b(g, 0.085, 0.035, 0.042, 0xc3c8cc, 0, 0.167, 0);
      b(g, 0.03, 0.02, 0.035, 0x3a3f44, -0.02, 0.19, 0);
      b(g, 0.03, 0.06, 0.02, 0xffb02e, 0.015, 0.23, 0).rotation.z = 0.15;
      b(g, 0.016, 0.03, 0.022, 0xffe27a, 0.015, 0.22, 0);
    },
    municao(g) {
      b(g, 0.2, 0.09, 0.13, 0x6e5a2a, 0, 0.045, 0);
      b(g, 0.202, 0.03, 0.132, D.municao.c, 0, 0.045, 0);
      for (let i = 0; i < 4; i++) {
        cyl(0.02, 0.02, 0.07, 0xc9a227, -0.06 + i * 0.04, 0.12, 0, g, 7);
        cyl(0.002, 0.02, 0.035, 0xb0603a, -0.06 + i * 0.04, 0.172, 0, g, 7);
      }
    },
    cartucho(g) {
      for (let i = 0; i < 4; i++) {
        const x = -0.09 + i * 0.06;
        cyl(0.026, 0.026, 0.12, D.cartucho.c, x, 0.085, 0, g, 8);
        cyl(0.029, 0.029, 0.035, 0xc9a227, x, 0.018, 0, g, 8);
      }
    },
    galao(g) {
      b(g, 0.3, 0.34, 0.15, D.galao.c, 0, 0.17, 0);
      b(g, 0.17, 0.04, 0.05, shade(D.galao.c, 0.7), -0.03, 0.39, 0);
      for (const s of [-1, 1])
        b(g, 0.04, 0.05, 0.05, shade(D.galao.c, 0.7), -0.03 + s * 0.065, 0.35, 0);
      b(g, 0.05, 0.07, 0.05, 0x26323a, 0.11, 0.37, 0).rotation.z = -0.4;
      for (const r of [0.75, -0.75])
        b(g, 0.03, 0.26, 0.156, shade(D.galao.c, 0.75), 0, 0.17, 0).rotation.z = r;
    },
  };
})();
