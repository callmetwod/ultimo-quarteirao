'use strict';
// A cena do protótipo de voxel: quem aparece, o mundo em três jeitos, câmera e números

/* ---------- mundo ---------- */
/* a mesma rua descrita uma vez só: [x, y, z, largura, altura, fundo, cor, tipo] em metros */
const STREET = [];
const put = (x, y, z, w, h, d, c, kind = 'base') => STREET.push([x, y, z, w, h, d, c, kind]);
{
  put(-7, -0.2, -5, 14, 0.2, 10, 0x4b5a34); // terra e mato
  put(-7, -0.1, 0.6, 14, 0.1, 4.4, 0x313236); // asfalto
  put(-7, -0.1, -0.9, 14, 0.2, 1.5, 0x8b877c); // calçada
  for (let x = -6.6; x < 6.8; x += 1.8) put(x, 0, 2.7, 0.9, 0.04, 0.14, 0xd6a72a);
  // muro, portão e casa
  put(-7, 0, -1.3, 4.2, 1.7, 0.3, 0xa4563c);
  put(-7, 1.7, -1.35, 4.2, 0.1, 0.4, 0xc9c0ac);
  put(0.2, 0, -1.3, 1.6, 1.7, 0.3, 0xa4563c);
  put(0.2, 1.7, -1.35, 1.6, 0.1, 0.4, 0xc9c0ac);
  for (let x = -2.7; x < 0.15; x += 0.3) put(x, 0.05, -1.2, 0.1, 1.55, 0.1, 0x23282b);
  for (const y of [0.25, 1.3]) put(-2.8, y, -1.18, 3, 0.1, 0.06, 0x23282b);
  put(2.2, 0, -4.6, 4.4, 2.8, 3, 0xd8b56a);
  put(2, 2.8, -4.8, 4.8, 0.3, 3.4, 0x8d4a32);
  put(2.4, 3.1, -4.4, 4, 0.3, 2.6, 0x8d4a32);
  put(3, 0, -1.65, 0.9, 2, 0.1, 0x4d3524);
  put(4.5, 1, -1.65, 1.3, 1, 0.08, 0x2c3f4a);
  put(4.45, 0.9, -1.65, 1.4, 0.1, 0.2, 0xc9c0ac);
  put(5.1, 1, -1.58, 0.1, 1, 0.04, 0xc9c0ac);
  put(-6, 0, -4.4, 2.6, 2.2, 2.4, 0x6f8f93);
  put(-6.2, 2.2, -4.6, 3, 0.3, 2.8, 0x8d4a32);
  // poste, carro e entulho
  put(-3.9, 0, -0.5, 0.2, 4.2, 0.2, 0x77736a, 'prop');
  put(-4.4, 3.8, -0.5, 1.2, 0.1, 0.1, 0x4d3524, 'prop');
  put(2.4, 0.35, 1.3, 2.8, 0.6, 1.3, 0x9c3b2e, 'prop');
  put(3.0, 0.95, 1.4, 1.5, 0.55, 1.1, 0x9c3b2e, 'prop');
  put(3.1, 1.05, 1.35, 1.3, 0.35, 1.2, 0x2c3f4a, 'prop');
  put(2.3, 0.45, 1.5, 0.15, 0.2, 0.9, 0xd9d2b4, 'prop');
  for (const x of [2.7, 4.4])
    for (const z of [1.2, 2.45]) put(x, 0, z, 0.6, 0.6, 0.25, 0x17171a, 'prop');
  for (const [x, z, s] of [
    [-5, 0.9, 0.4],
    [-4.6, 1.2, 0.2],
    [1.2, -0.6, 0.3],
    [5.6, 0.7, 0.35],
    [-1.8, 3.9, 0.25],
  ])
    put(x, 0.1 * (z < 0.6), z, s, s * 0.6, s, 0x6d655a, 'prop');
  // mato e papel no chão
  for (let i = 0; i < 260; i++) {
    const x = -6.9 + noise(i, 1, 2) * 13.8,
      back = noise(i, 3, 4) < 0.85,
      z = back ? -4.9 + noise(i, 5, 6) * 3.5 : 0.7 + noise(i, 7, 8) * 4;
    if (back && x > 2 && z < -1.5) continue;
    if (back && x < -3.4 && x > -6 && z < -2) continue;
    if (back)
      put(
        x,
        0,
        z,
        0.07,
        0.12 + noise(i, 9, 1) * 0.25,
        0.07,
        [0x5f7a35, 0x7c8f3c, 0x3f5a2c][i % 3],
        'tuft',
      );
    else put(x, 0, z, 0.2, 0.015, 0.14, [0xbfb7a2, 0x8d8a80][i % 2], 'tuft');
  }
}
const U = 0.1; // cubo do cenário: 10 cm
const snap = (v) => Math.round(v / U);
function voxelize(list) {
  const v = new Vox();
  for (const [x, y, z, w, h, d, c] of list) {
    const x0 = snap(x),
      y0 = snap(y),
      z0 = snap(z),
      nx = Math.max(1, snap(w)),
      ny = Math.max(1, snap(h)),
      nz = Math.max(1, snap(d));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++)
        for (let k = 0; k < nz; k++) {
          // manchas e juntas de tijolo: cor em blocos, pra continuar dando pra juntar faces
          const n = noise((x0 + i) >> 2, (y0 + j) >> 1, (z0 + k) >> 2);
          let col = n > 0.8 ? shade(c, 0.88) : n < 0.12 ? shade(c, 1.1) : c;
          if (c == 0xa4563c && ((y0 + j) % 3 == 0 || (x0 + i + (((y0 + j) / 3) | 0) * 2) % 5 == 0))
            col = 0xb98a72;
          v.set(x0 + i, y0 + j, z0 + k, col);
        }
  }
  return v;
}
function smooth(list, group) {
  const g = new THREE.Group();
  for (const [x, y, z, w, h, d, c] of list) box(w, h, d, c, x + w / 2, y + h / 2, z + d / 2, g);
  bake(g);
  group.add(g);
  return g;
}
const WORLDS = {},
  INFO = {};
function world(id) {
  if (WORLDS[id]) return WORLDS[id];
  const g = (WORLDS[id] = new THREE.Group());
  S.add(g);
  if (id == 'liso') smooth(STREET, g);
  else if (id == 'cubos') {
    const v = voxelize(STREET);
    voxMesh(v, U, g, 0, 0, 0, { greedy: true, noBottom: true });
    INFO.cubes = v.m.size;
  } else {
    // misto: chão e paredes lisos; o que chama o olho vira cubo
    smooth(
      STREET.filter((b) => b[7] == 'base'),
      g,
    );
    voxMesh(voxelize(STREET.filter((b) => b[7] != 'base')), U, g, 0, 0, 0, {
      greedy: true,
      noBottom: true,
    });
    // tijolos soltos e lascas em cubos por cima do muro liso
    const t = new Vox();
    for (let i = 0; i < 150; i++) {
      const right = i % 4 == 0,
        x = right ? 2 + ((noise(i, 2, 2) * 14) | 0) : -70 + ((noise(i, 2, 2) * 40) | 0),
        y = (noise(i, 4, 4) * 17) | 0;
      t.fill(x, y, -10, 2, 1, 1, [0x8a4430, 0xb96a4a, 0xb98a72][i % 3]);
    }
    for (let x = -70; x < -28; x++) if (noise(x, 5, 5) > 0.6) t.set(x, 18, -12, 0x5f7a35);
    voxMesh(t, U, g, 0, 0, 0, { greedy: true });
  }
  return g;
}

/* ---------- quem aparece ---------- */
const LOOK = playerLook({ torso: 'jaqueta', legs: 'jeans' });
const ZLOOK = {
  zombie: true,
  skin: 0x879271,
  shirt: 0x6a3a34,
  pants: 0x33404a,
  hair: 0x34301f,
  sleeves: false,
  torn: -1,
  ribs: true,
  bare: 1,
};
const OLD = { ...LOOK, zombie: true, skin: 0x8f9480 };
const PACK = D.trilha.c;
const now_ = (look, pack) => person({ ...look, pack: pack ? [PACK, 1.1] : null });
const vox_ = (look, pack) => voxPerson({ ...look, pack: pack ? PACK : null });
const CAST = [
  { name: 'Você', look: LOOK, pack: true },
  { name: 'Zumbi', look: ZLOOK },
  { name: 'Seu antigo eu', look: OLD, pack: true, mark: true },
].map((c) => {
  const a = now_(c.look, c.pack),
    b = vox_(c.look, c.pack);
  if (c.mark) {
    mark(a);
    mark(b);
  }
  return { ...c, a, b };
});

/* ---------- cena, câmera e botões ---------- */
const state = { world: 'misto', who: 'b', cam: 'cena', pick: 0, spin: 0.25, walk: true };
const ui = (id) => document.getElementById(id);
function choose(group, value) {
  for (const b of ui(group).querySelectorAll('button'))
    b.setAttribute('aria-pressed', b.dataset.v == value);
}
function sync() {
  for (const id of ['liso', 'cubos', 'misto']) {
    if (id == state.world) world(id).visible = true;
    else if (WORLDS[id]) WORLDS[id].visible = false;
  }
  const pair = state.cam == 'comparar';
  CAST.forEach((c, i) => {
    c.a.g.visible = pair ? i == state.pick : state.who == 'a';
    c.b.g.visible = pair ? i == state.pick : state.who == 'b';
  });
  ui('whoRow').hidden = pair;
  ui('pickRow').hidden = !pair;
  ui('tags').hidden = !pair;
  choose('worldRow', state.world);
  choose('whoRow', state.who);
  choose('camRow', state.cam);
  choose('pickRow', state.pick);
}
for (const [row, prop] of [
  ['worldRow', 'world'],
  ['whoRow', 'who'],
  ['camRow', 'cam'],
  ['pickRow', 'pick'],
])
  ui(row).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state[prop] = prop == 'pick' ? +b.dataset.v : b.dataset.v;
    if (prop == 'cam') state.spin = state.cam == 'comparar' ? 0.3 : 0.25;
    sync();
  });
let last = null;
R.domElement.style.touchAction = 'none';
R.domElement.addEventListener('pointerdown', (e) => (last = e.clientX));
addEventListener('pointerup', () => (last = null));
addEventListener('pointermove', (e) => {
  if (last === null) return;
  state.spin += (e.clientX - last) * 0.01;
  last = e.clientX;
});

sun.position.set(5, 9, 7);
sun.intensity = 0.95;
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.03;
hemi.intensity = 0.75;
S.background.set(0x77838d);
S.fog.color.set(0x77838d);
S.fog.near = 16;
S.fog.far = 48;

function place(m, x, z, yaw) {
  m.g.position.set(x, 0, z);
  m.g.rotation.y = yaw;
}
function pose(c, m, t, moving) {
  const v = c.look.zombie ? 0.55 : 1.2,
    k = moving ? 1 : 0;
  gait(m, stepPhase(v, t * v), { v, k });
  const s = Math.sin(t * (c.look.zombie ? 2.2 : 4));
  if (c.look.zombie) {
    m.arms.forEach((a, i) => setArm(a, -1.25 + s * 0.1 * (i ? 1 : -1), -0.25));
    m.spine.rotation.x = 0.16;
    m.head.rotation.z = Math.sin(t * 1.3) * 0.18;
    m.head.rotation.x = 0.1;
  } else {
    m.arms.forEach((a, i) => setArm(a, moving ? s * (i ? -0.45 : 0.45) : s * 0.02, -0.15));
    m.spine.rotation.x = 0.04;
  }
}
function tris(root) {
  let n = 0;
  root.traverse(
    (o) => o.isMesh && (n += (o.geometry.index || o.geometry.attributes.position).count / 3),
  );
  return n;
}
let frames = 0,
  since = 0,
  fps = 0;
function frame(ms) {
  const t = ms / 1000,
    narrow = innerWidth < innerHeight;
  if (state.cam == 'comparar') {
    const c = CAST[state.pick];
    [c.a, c.b].forEach((m, i) => {
      place(m, i ? 0.62 : -0.62, 2.2, state.spin);
      pose(c, m, t * 0.6, true);
    });
    const d = narrow ? 4.1 : 3.3;
    C.position.set(0, 1.55, 2.2 + d);
    C.lookAt(0, narrow ? 0.85 : 0.95, 2.2);
  } else {
    // a cena: você vem andando pela calçada e os dois vêm atrás
    const u = (t % 14) / 14,
      px = -2.6 + u * 4.6;
    const spots = [
      [px, -0.05, Math.PI / 2],
      [px - 1.7, 0.95, Math.PI / 2 - 0.3],
      [px - 3, -0.1, Math.PI / 2],
    ];
    CAST.forEach((c, i) => {
      for (const m of [c.a, c.b]) {
        place(m, ...spots[i]);
        pose(c, m, t + i * 0.7, true);
      }
    });
    const game = state.cam == 'jogo',
      d = game ? 9.5 : narrow ? 6.4 : 4.6,
      y = game ? 6.6 : 2.2,
      a = state.spin,
      tx = px - 1.4;
    C.position.set(tx + Math.sin(a) * d, y, Math.cos(a) * d);
    C.lookAt(tx, game ? 0.4 : 0.9, -0.1);
  }
  R.render(S, C);
  frames++;
  if (ms - since > 600) {
    fps = Math.round((frames * 1000) / (ms - since));
    frames = 0;
    since = ms;
    const n = (v) => v.toLocaleString('pt-BR');
    const chars = CAST.flatMap((c) => [c.a.g, c.b.g]).filter((g) => g.visible);
    let text = `cenário: ${n(tris(WORLDS[state.world]))} triângulos\nbonecos na tela: ${n(chars.reduce((a, g) => a + tris(g), 0))} · ${fps} fps`;
    if (state.world == 'cubos')
      text += `\n${n(INFO.cubes)} cubos no cenário: sem otimizar, ${n(INFO.cubes * 12)} triângulos`;
    ui('stats').textContent = text;
  }
  ui('note').textContent = NOTES[state.world];
  requestAnimationFrame(frame);
}
const NOTES = {
  liso: 'Mundo liso: o jeito de hoje. O mais leve.',
  cubos: 'Tudo em cubos, juntando faces iguais. Mais estilo, mais pesado.',
  misto: 'Chão e parede lisos, detalhe em cubos. É o que eu recomendo.',
};
sync();
requestAnimationFrame(frame);
