'use strict';
// Peças dos modelos low poly: junção de malhas, armas e itens de mão

const shade = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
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
    gone = [];
  const walk = (o, m) => {
    for (const c of o.children) {
      if (c.userData.joint || c.userData.keep) continue;
      c.updateMatrix();
      const cm = m.clone().multiply(c.matrix);
      if (c.isMesh) {
        const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        g.applyMatrix4(cm);
        const p = g.attributes.position,
          n = g.attributes.normal,
          k = c.material.color;
        for (let i = 0; i < p.count; i++) {
          pos.push(p.getX(i), p.getY(i), p.getZ(i));
          nor.push(n.getX(i), n.getY(i), n.getZ(i));
          col.push(k.r, k.g, k.b);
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
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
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
