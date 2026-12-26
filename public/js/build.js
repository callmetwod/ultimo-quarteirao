'use strict';
// Construção: armadilha, alarme, barricada, estacas, porteira e tapume.
// As peças altas ocupam um quadrado do chão; armadilha e alarme ficam rentes a ele

const BUILDS = {
  trap: {
    n: 'Armadilha de pregos',
    boards: 1,
    nails: 3,
    flat: true,
    info: 'Machuca e atordoa quem pisar',
  },
  cans: {
    n: 'Alarme de latas',
    boards: 1,
    nails: 2,
    flat: true,
    info: 'Avisa quando um zumbi passar',
  },
  barricade: {
    n: 'Barricada',
    boards: 2,
    nails: 2,
    hp: 150,
    info: 'Segura a passagem, dá pra ver por cima',
  },
  spikes: { n: 'Estacas', boards: 2, nails: 4, hp: 120, info: 'Fere quem tentar derrubar' },
  gate: {
    n: 'Porteira',
    boards: 3,
    nails: 4,
    hp: 200,
    info: 'Abre e fecha: você passa e tranca atrás',
  },
  wall: { n: 'Tapume', boards: 3, nails: 4, hp: 230, info: 'Alto: segura e tampa a visão' },
};
let builds = [];
const boardsNear = () =>
  drops.filter((d) => d.it.id == 'tabua' && Math.hypot(d.x - P.x, d.z - P.z) < 3);
const boardCount = () => P.hands.filter((i) => i && i.id == 'tabua').length + boardsNear().length;
const nailsFor = (n) => carried().find((i) => i.id == 'pregos' && i.uses >= n);
const hammer = () => carried().find((i) => i.id == 'martelo');

function buildSpot(turn) {
  const x = Math.round(P.x + Math.sin(P.yaw) * 1.2),
    z = Math.round(P.z + Math.cos(P.yaw) * 1.2),
    horiz = Math.abs(Math.cos(P.yaw)) >= Math.abs(Math.sin(P.yaw)) != !!turn;
  const busy =
    solids.some((s) => Math.abs(x - s.x) < s.hw + 0.3 && Math.abs(z - s.z) < s.hd + 0.3) ||
    Math.hypot(x - P.x, z - P.z) < 0.6 ||
    zombies.some((q) => !q.dead && Math.hypot(x - q.x, z - q.z) < 0.7);
  return { x, z, horiz, busy };
}
function lacking(kind) {
  const b = BUILDS[kind];
  if (!hammer()) return 'falta martelo';
  if (!nailsFor(b.nails)) return 'faltam ' + b.nails + ' pregos';
  if (boardCount() < b.boards) return 'faltam tábuas (' + boardCount() + '/' + b.boards + ')';
  return '';
}
/* o desenho da peça; a porteira tem a folha separada, pra girar na dobradiça */
function buildMesh(kind, x, z, horiz) {
  const g = new THREE.Group(),
    frame = new THREE.Group(),
    wood = 0x9c7546,
    iron = 0x8d949b;
  g.position.set(x, 0, z);
  if (!horiz) g.rotation.y = Math.PI / 2;
  if (kind == 'trap') {
    put(frame, 0.9, 0.06, 0.5, wood, 0, 0.04, 0);
    for (let i = -3; i <= 3; i++)
      put(frame, 0.03, 0.14, 0.03, 0xb8bec4, i * 0.12, 0.13, (i % 2) * 0.12);
  } else if (kind == 'cans') {
    for (const d of [-0.5, 0.5]) put(frame, 0.07, 0.42, 0.07, shade(wood, 0.7), d, 0.21, 0);
    put(frame, 1, 0.012, 0.012, 0xd8d2c0, 0, 0.36, 0);
    for (let i = -2; i <= 2; i++) {
      const can = put(frame, 0.08, 0.12, 0.08, i % 2 ? 0xb03a2e : iron, i * 0.18, 0.27, 0);
      can.rotation.z = i * 0.13;
    }
  } else {
    const h = kind == 'wall' ? 1.9 : kind == 'gate' ? 1.25 : 0.95;
    for (const d of [-0.5, 0.5].map((v) => v * (kind == 'gate' ? 1 : 0.84))) {
      put(frame, 0.12, h, 0.12, shade(wood, 0.7), d, h / 2, 0);
      if (kind != 'gate') put(frame, 0.14, 0.1, 0.62, shade(wood, 0.6), d, 0.05, 0);
    }
    if (kind == 'wall')
      for (let i = 0; i < 5; i++)
        put(
          frame,
          1.02,
          0.34,
          0.08,
          shade(wood, 0.82 + speck(x, z, i) * 0.3),
          0,
          0.22 + i * 0.37,
          0.09,
        );
    else if (kind == 'barricade') {
      for (const y of [0.45, 0.8]) put(frame, 1.04, 0.2, 0.08, wood, 0, y, 0.09);
      put(frame, 1.2, 0.14, 0.07, shade(wood, 0.85), 0, 0.62, 0.14).rotation.z = 0.5;
    } else if (kind == 'spikes') {
      put(frame, 1.04, 0.16, 0.16, shade(wood, 0.8), 0, 0.55, 0);
      for (let i = -3; i <= 3; i++) {
        const side = i % 2 ? -1 : 1,
          stake = put(frame, 0.06, 0.8, 0.06, shade(wood, 1.1), i * 0.14, 0.62, side * 0.22);
        stake.rotation.x = side * 0.85;
        put(stake, 0.035, 0.12, 0.035, 0xe0c99a, 0, 0.45, 0);
      }
    }
  }
  bake(frame);
  g.add(frame);
  if (kind == 'gate') {
    const leaf = new THREE.Group();
    for (let i = 0; i < 5; i++)
      put(leaf, 0.12, 1.1, 0.06, shade(wood, 0.85 + speck(x, z, i) * 0.3), 0.1 + i * 0.19, 0.63, 0);
    for (const y of [0.32, 0.95]) put(leaf, 0.92, 0.1, 0.05, shade(wood, 0.65), 0.46, y, 0.06);
    put(leaf, 0.07, 0.1, 0.05, iron, 0.82, 0.68, 0.07);
    bake(leaf);
    leaf.position.x = -0.46;
    g.add(leaf);
    g.userData.leaf = leaf;
  }
  return g;
}
function addBuild(kind, x, z, horiz, hp, open) {
  const def = BUILDS[kind],
    g = buildMesh(kind, x, z, horiz);
  S.add(g);
  const o = solid({
    build: kind,
    kind: 'build',
    k: { n: def.n },
    x,
    z,
    horiz,
    hw: horiz ? 0.5 : 0.2,
    hd: horiz ? 0.2 : 0.5,
    hp: hp ?? def.hp,
    open: !!open,
    sight: kind != 'wall',
    g,
  });
  if (o.open) g.userData.leaf.rotation.y = -1.7;
  builds.push(o);
  return o;
}
function toggleGate(o) {
  // não fecha em cima de ninguém
  if (
    o.open &&
    [P, ...zombies.filter((q) => !q.dead)].some(
      (q) => Math.abs(q.x - o.x) < o.hw + 0.25 && Math.abs(q.z - o.z) < o.hd + 0.25,
    )
  )
    return say('Tem alguém no vão da porteira');
  o.open = !o.open;
  snd(o.open ? 'doorOpen' : 'doorClose', 0.7);
  makeGrid();
  saveGame();
}
const health = (o) => Math.ceil((o.hp / BUILDS[o.build].hp) * 100);
const canMend = (o) => o.hp < BUILDS[o.build].hp * 0.7 && hammer() && nailsFor(1);
function mend(o) {
  const nails = nailsFor(1);
  if (--nails.uses <= 0) removeFromMe(nails);
  o.hp = BUILDS[o.build].hp;
  snd('hammer', 0.9);
  din(0.8);
  noise(10);
  say(o.k.n + ' consertada');
}
function buildTick(dt) {
  for (const o of builds) {
    const leaf = o.g.userData.leaf;
    if (leaf) leaf.rotation.y += ((o.open ? -1.7 : 0) - leaf.rotation.y) * Math.min(1, dt * 8);
  }
}

// antes de montar, a peça aparece fantasma: anda junto, gira, fica vermelha se não couber
let placing = null;
const ghostMat = (c) =>
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false }),
  GHOST_OK = ghostMat(0x8fd06a),
  GHOST_NO = ghostMat(0xd0604a);
function placeAt() {
  const b = BUILDS[placing.kind],
    at = buildSpot(placing.turn);
  if (b.flat) {
    at.x = P.x + Math.sin(P.yaw) * 0.9;
    at.z = P.z + Math.cos(P.yaw) * 0.9;
    at.busy = blocked(at.x, at.z);
  }
  return at;
}
function startPlacing(kind) {
  const why = lacking(kind);
  if (why) return say('Não dá: ' + why);
  closePanel();
  cancelPlacing();
  placing = { kind, turn: false, g: null, key: '' };
  $('place').style.display = 'flex';
  $('placeName').textContent = BUILDS[kind].n;
}
function cancelPlacing() {
  if (!placing) return;
  if (placing.g) dropGhost(placing.g);
  placing = null;
  $('place').style.display = 'none';
}
function dropGhost(g) {
  S.remove(g);
  g.traverse((m) => m.geometry && m.geometry.dispose());
}
function placeTick() {
  if (!placing) return;
  if (!running || grab || lacking(placing.kind)) return cancelPlacing();
  const at = placeAt(),
    key = placing.kind + at.horiz;
  if (key != placing.key) {
    if (placing.g) dropGhost(placing.g);
    placing.g = buildMesh(placing.kind, at.x, at.z, at.horiz);
    placing.key = key;
    S.add(placing.g);
  }
  placing.g.position.set(at.x, 0, at.z);
  const m = at.busy ? GHOST_NO : GHOST_OK;
  placing.g.traverse(
    (o) => o.isMesh && ((o.material = m), (o.castShadow = o.receiveShadow = false)),
  );
}

function removeBuild(o, boards) {
  S.remove(o.g);
  solids.splice(solids.indexOf(o), 1);
  builds.splice(builds.indexOf(o), 1);
  for (let i = 0; i < boards; i++) dropItem(mk('tabua'), o.x, o.z);
  makeGrid();
}
function construct(kind, turn) {
  const why = lacking(kind);
  if (why) return say('Não dá: ' + why);
  const b = BUILDS[kind],
    at = buildSpot(turn);
  if (!b.flat && at.busy) return say('Sem espaço aí na frente');
  const nails = nailsFor(b.nails);
  nails.uses -= b.nails;
  if (nails.uses <= 0) removeFromMe(nails);
  let need = b.boards;
  P.hands.forEach((it, i) => {
    if (need && it && it.id == 'tabua') {
      P.hands[i] = null;
      need--;
    }
  });
  for (const d of boardsNear().slice(0, need)) unDrop(d);
  if (b.flat) addTrap(P.x + Math.sin(P.yaw) * 0.9, P.z + Math.cos(P.yaw) * 0.9, undefined, kind);
  else {
    addBuild(kind, at.x, at.z, at.horiz);
    makeGrid();
  }
  closePanel();
  [0, 1, 2].forEach((i) => setTimeout(() => snd('hammer', 0.9), i * 220));
  din(1.6);
  noise(13);
  say(b.n + ': pronto');
  refreshLook();
  saveGame();
}
function openBuild() {
  closePanel();
  openedAt = performance.now();
  bagOpen = false;
  const p = $('panel');
  p.style.display = 'block';
  p.innerHTML = '';
  const head = node('h2', null, p, 'Construir');
  node('button', null, head, 'Fechar').onclick = () => closePanel();
  node(
    'small',
    'note',
    p,
    'Tábuas por perto: ' + boardCount() + '. Escolha, mire o lugar e monte.',
  );
  for (const [kind, b] of Object.entries(BUILDS)) {
    const why = lacking(kind),
      r = node('div', 'it', p),
      s = node('span', null, r, b.n);
    node(
      'small',
      null,
      s,
      b.info + ' · ' + b.boards + ' tábua(s), ' + b.nails + ' pregos' + (why ? ' · ' + why : ''),
    );
    const btn = node('button', null, r, 'Escolher');
    btn.disabled = !!why;
    btn.onclick = () => performance.now() - openedAt > 400 && startPlacing(kind);
  }
}
function confirmPlacing() {
  if (!placing) return;
  if (placeAt().busy) return say('Sem espaço aí');
  const { kind, turn } = placing;
  cancelPlacing();
  construct(kind, turn);
}
