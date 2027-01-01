'use strict';
// O protótipo: escolher o seu boneco, ver a cena e forçar o celular com muitas quadras e zumbis

/* ---------- mundo ---------- */
/* a mesma quadra descrita uma vez só: [x, y, z, largura, altura, fundo, cor, tipo] em metros */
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
function cubes(vox, group, fast) {
  if (!fast) return voxMesh(vox, U, group, 0, 0, 0, { greedy: true, noBottom: true });
  const b = new Baker().add(vox, U, [0, 0, 0], 0, { jitter: 0.04, noBottom: true }).build();
  const m = new THREE.Mesh(b.geometry, b.material);
  m.castShadow = m.receiveShadow = true;
  group.add(m);
  return m;
}
const BLOCKS = {},
  INFO = {};
function block(id, fast) {
  const k = id + fast;
  if (BLOCKS[k]) return BLOCKS[k];
  const g = (BLOCKS[k] = new THREE.Group());
  if (id == 'liso') smooth(STREET, g);
  else if (id == 'cubos') {
    const v = voxelize(STREET);
    cubes(v, g, fast);
    INFO.cubes = v.m.size;
  } else {
    // misto: chão e paredes lisos; o que chama o olho vira cubo
    smooth(
      STREET.filter((b) => b[7] == 'base'),
      g,
    );
    const v = voxelize(STREET.filter((b) => b[7] != 'base'));
    const t = v;
    for (let i = 0; i < 150; i++) {
      const right = i % 4 == 0,
        x = right ? 2 + ((noise(i, 2, 2) * 14) | 0) : -70 + ((noise(i, 2, 2) * 40) | 0),
        y = (noise(i, 4, 4) * 17) | 0;
      t.fill(x, y, -10, 2, 1, 1, [0x8a4430, 0xb96a4a, 0xb98a72][i % 3]);
    }
    for (let x = -70; x < -28; x++) if (noise(x, 5, 5) > 0.6) t.set(x, 18, -12, 0x5f7a35);
    cubes(v, g, fast);
  }
  return g;
}
/* n x n quadras dividindo a mesma malha: o que fica fora da tela nem é desenhado */
const WORLD = new THREE.Group();
S.add(WORLD);
let built = '';
function world(id, side, fast) {
  const k = `${id} ${side} ${fast}`;
  if (k == built) return;
  built = k;
  WORLD.clear();
  const one = block(id, fast),
    half = (side - 1) / 2;
  for (let i = 0; i < side; i++)
    for (let j = 0; j < side; j++) {
      const c = one.clone();
      c.position.set((i - half) * 14, 0, (j - half) * 10);
      WORLD.add(c);
    }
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
const PACK = D.trilha.c;
const current = (look, pack) => person({ ...look, pack: pack ? [PACK, 1.1] : null });
const made = {};
/* o seu boneco no estilo escolhido; os zumbis e o seu antigo eu seguem em voxel */
const NAMES = { v1: '1 · Parrudo', v2: '2 · Cabeção', v3: '3 · Aventureiro', v4: '4 · Esguio' };
function doll(who, style, fast) {
  const mine = who == 'you' && VARS[style],
    k = mine ? style : `${who} ${fast}`;
  if (made[k]) return made[k];
  let m;
  if (mine) m = VARS[style]();
  else {
    const look = who == 'zombie' ? ZLOOK : { ...LOOK, zombie: who == 'old', skin: 0x8f9480 };
    if (who == 'you') look.skin = LOOK.skin;
    m = voxPerson({ ...look, pack: who != 'zombie' ? PACK : null }, { fast });
  }
  if (who == 'old') mark(m);
  m.walks = !!mine;
  m.g.visible = false;
  return (made[k] = m);
}
/* a horda: cópias que dividem a malha; os de longe usam o boneco simples */
const HORDE = { near: [], far: [], key: '' };
let farDoll = null;
function horde(n, style, fast) {
  const k = `${n} ${style} ${fast}`;
  if (k == HORDE.key) return;
  HORDE.key = k;
  for (const m of [...HORDE.near, ...HORDE.far]) S.remove(m.g);
  HORDE.near = [];
  HORDE.far = [];
  if (!n) return;
  const near = doll('zombie', style, fast);
  farDoll = farDoll || skinPlain(current(ZLOOK, false));
  farDoll.g.visible = false;
  for (let i = 0; i < n; i++) {
    const a = fast ? twin(near) : voxPerson(ZLOOK, { fast });
    a.g.visible = true;
    HORDE.near.push(a);
    if (fast) {
      const b = twin(farDoll);
      b.g.visible = false;
      HORDE.far.push(b);
    }
  }
}

/* ---------- cena, câmera e botões ---------- */
const state = {
  tab: 'boneco',
  style: 'todos',
  world: 'cubos',
  side: 3,
  z: 20,
  fast: 1,
  spin: 0.25,
};
const ui = (id) => document.getElementById(id);
const ROWS = {
  tabRow: 'tab',
  styleRow: 'style',
  worldRow: 'world',
  sideRow: 'side',
  zRow: 'z',
  fastRow: 'fast',
};
const NUM = ['side', 'z', 'fast'];
function sync() {
  for (const [row, prop] of Object.entries(ROWS))
    for (const b of ui(row).querySelectorAll('button'))
      b.setAttribute('aria-pressed', b.dataset.v == String(state[prop]));
  const heavy = state.tab == 'pesado',
    pick = state.tab == 'boneco';
  ui('styleRow').hidden = !pick;
  ui('worldRow').hidden = pick;
  ui('sideRow').hidden = ui('zRow').hidden = ui('fastRow').hidden = !heavy;
  ui('tags').hidden = !pick;
  ui('note').textContent = pick
    ? 'Arraste pra girar. Escolha um número.'
    : heavy
      ? 'Aumente até o fps cair. A tela trava em 60.'
      : 'A cena com o boneco escolhido.';
}
for (const [row, prop] of Object.entries(ROWS))
  ui(row).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state[prop] = NUM.includes(prop) ? +b.dataset.v : b.dataset.v;
    if (prop == 'tab') state.spin = 0.25;
    ui('stats').textContent = 'montando…';
    setTimeout(sync, 30);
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
  m.g.visible = true;
}
function pose(zombie, m, t) {
  if (m.walks) return walkVar(m, t);
  const v = zombie ? 0.55 : 1.2;
  gait(m, stepPhase(v, t * v), { v, k: 1 });
  const s = Math.sin(t * (zombie ? 2.2 : 4));
  if (zombie) {
    m.arms.forEach((a, i) => setArm(a, -1.25 + s * 0.1 * (i ? 1 : -1), -0.25));
    m.spine.rotation.x = 0.16;
    m.head.rotation.z = Math.sin(t * 1.3) * 0.18;
    m.head.rotation.x = 0.1;
  } else {
    m.arms.forEach((a, i) => setArm(a, s * (i ? -0.45 : 0.45), -0.15));
    m.spine.rotation.x = 0.04;
  }
}
function focus(x, z) {
  sun.position.set(x + 5, 9, z + 7);
  sun.target.position.set(x, 0, z);
}
let frames = 0,
  since = 0;
function frame(ms) {
  const t = ms / 1000,
    narrow = innerWidth < innerHeight,
    heavy = state.tab == 'pesado',
    fast = !!state.fast || !heavy;
  for (const m of Object.values(made)) m.g.visible = false;
  const solo = state.tab == 'boneco';
  WORLD.visible = !solo;
  hemi.intensity = solo ? 1.05 : 0.75;
  if (!solo) world(state.world, heavy ? state.side : 1, fast);
  horde(heavy ? state.z : 0, state.style, fast);
  // na cena e no teste, "os 4" usa o primeiro
  const mine = VARS[state.style] ? state.style : 'v1';
  if (solo) {
    const all = state.style == 'todos',
      ids = all ? Object.keys(VARS) : [state.style],
      d = all ? 7.4 : narrow ? 4.4 : 3.4,
      mid = all ? 1.38 : 0.75;
    C.position.set(0, mid + d * 0.16, d);
    C.lookAt(0, mid - (narrow ? 0.45 : 0.15), 0);
    C.updateMatrixWorld();
    const tags = ui('tags');
    if (tags.dataset.for != state.style) {
      tags.dataset.for = state.style;
      tags.innerHTML = ids.map((id) => `<span>${NAMES[id]}</span>`).join('');
    }
    ids.forEach((id, i) => {
      const m = doll('you', id, true),
        x = all ? (i % 2 ? 0.62 : -0.62) : 0,
        y = all && i < 2 ? 2.2 : 0;
      place(m, x, 0, state.spin);
      m.g.position.y = y;
      walkVar(m, t * 0.6);
      const at = new THREE.Vector3(x, y - 0.06, 0).project(C),
        tag = tags.children[i];
      tag.style.left = `${((at.x + 1) / 2) * innerWidth}px`;
      tag.style.top = `${((1 - at.y) / 2) * innerHeight}px`;
    });
    focus(0, 0);
  } else if (!heavy) {
    const px = -2.6 + ((t % 14) / 14) * 4.6,
      cast = [
        ['you', px, -0.05, Math.PI / 2],
        ['zombie', px - 1.7, 0.95, Math.PI / 2 - 0.3],
        ['old', px - 3, -0.1, Math.PI / 2],
      ];
    cast.forEach(([who, x, z, yaw], i) => {
      const m = doll(who, mine, true);
      place(m, x, z, yaw);
      pose(who != 'you', m, t + i * 0.7);
    });
    const d = narrow ? 6.4 : 4.6,
      tx = px - 1.4;
    C.position.set(tx + Math.sin(state.spin) * d, 2.2, Math.cos(state.spin) * d);
    C.lookAt(tx, 0.9, -0.1);
    focus(tx, 0);
  } else {
    // teste pesado: câmera do jogo, você no meio e a horda em volta
    const you = doll('you', mine, fast),
      px = Math.sin(t * 0.15) * 3,
      cx = px + Math.sin(state.spin) * 9,
      cz = 0.5 + Math.cos(state.spin) * 9;
    place(you, px, 0.5, (Math.cos(t * 0.15) > 0 ? 1 : -1) * (Math.PI / 2));
    pose(false, you, t);
    HORDE.near.forEach((a, i) => {
      const r = 2 + Math.sqrt(i) * 1.5,
        ang = i * 2.4 + t * 0.04,
        x = px + Math.cos(ang) * r,
        z = 0.5 + Math.sin(ang) * r * 0.6,
        yaw = Math.atan2(px - x, 0.5 - z),
        simple = fast && Math.hypot(x - cx, z - cz) > 12.5,
        m = simple ? HORDE.far[i] : a;
      a.g.visible = !simple;
      if (HORDE.far[i]) HORDE.far[i].g.visible = simple;
      place(m, x, z, yaw);
      pose(true, m, t + i);
    });
    C.position.set(cx, 6.6, cz);
    C.lookAt(px, 0.4, 0.5);
    focus(px, 0.5);
  }
  R.render(S, C);
  frames++;
  if (ms - since > 600) {
    const n = (v) => v.toLocaleString('pt-BR'),
      fps = Math.round((frames * 1000) / (ms - since));
    frames = 0;
    since = ms;
    ui('stats').textContent =
      `${fps} fps · ${n(R.info.render.triangles)} triângulos · ${n(R.info.render.calls)} desenhos`;
  }
  requestAnimationFrame(frame);
}
sync();
requestAnimationFrame(frame);
