'use strict';
// Construção: armadilha, barricada e tapume. As peças ocupam um quadrado do chão

const BUILDS = {
  trap: { n: 'Armadilha de pregos', boards: 1, nails: 3, info: 'Machuca e atordoa quem pisar' },
  barricade: { n: 'Barricada', boards: 2, nails: 2, hp: 150, info: 'Segura a passagem, dá pra ver por cima' },
  wall: { n: 'Tapume', boards: 3, nails: 4, hp: 230, info: 'Alto: segura e tampa a visão' },
};
let builds = [];
const boardsNear = () => drops.filter((d) => d.it.id == 'tabua' && Math.hypot(d.x - P.x, d.z - P.z) < 3);
const boardCount = () => P.hands.filter((i) => i && i.id == 'tabua').length + boardsNear().length;
const nailsFor = (n) => carried().find((i) => i.id == 'pregos' && i.uses >= n);
const hammer = () => carried().find((i) => i.id == 'martelo');

function buildSpot() {
  const x = Math.round(P.x + Math.sin(P.yaw) * 1.2),
    z = Math.round(P.z + Math.cos(P.yaw) * 1.2),
    horiz = Math.abs(Math.cos(P.yaw)) >= Math.abs(Math.sin(P.yaw));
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
function addBuild(kind, x, z, horiz, hp) {
  const def = BUILDS[kind],
    g = new THREE.Group();
  g.position.set(x, 0, z);
  if (!horiz) g.rotation.y = Math.PI / 2;
  const wood = 0x9c7546;
  for (const d of [-0.42, 0.42]) {
    put(g, 0.12, kind == 'wall' ? 1.9 : 0.95, 0.12, shade(wood, 0.7), d, kind == 'wall' ? 0.95 : 0.47, 0);
    put(g, 0.14, 0.1, 0.62, shade(wood, 0.6), d, 0.05, 0);
  }
  if (kind == 'wall')
    for (let i = 0; i < 5; i++)
      put(g, 1.02, 0.34, 0.08, shade(wood, 0.82 + speck(x, z, i) * 0.3), 0, 0.22 + i * 0.37, 0.09);
  else {
    for (const y of [0.45, 0.8]) put(g, 1.04, 0.2, 0.08, wood, 0, y, 0.09);
    put(g, 1.2, 0.14, 0.07, shade(wood, 0.85), 0, 0.62, 0.14).rotation.z = 0.5;
  }
  bake(g);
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
    sight: kind == 'barricade',
    g,
  });
  builds.push(o);
  return o;
}
function removeBuild(o, boards) {
  S.remove(o.g);
  solids.splice(solids.indexOf(o), 1);
  builds.splice(builds.indexOf(o), 1);
  for (let i = 0; i < boards; i++) dropItem(mk('tabua'), o.x, o.z);
  makeGrid();
}
function construct(kind) {
  const why = lacking(kind);
  if (why) return say('Não dá: ' + why);
  const b = BUILDS[kind],
    at = buildSpot();
  if (kind != 'trap' && at.busy) return say('Sem espaço aí na frente');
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
  if (kind == 'trap') addTrap(P.x + Math.sin(P.yaw) * 0.9, P.z + Math.cos(P.yaw) * 0.9);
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
  node('small', 'note', p, 'Tábuas por perto: ' + boardCount() + '. A peça fica na sua frente.');
  for (const [kind, b] of Object.entries(BUILDS)) {
    const why = lacking(kind),
      r = node('div', 'it', p),
      s = node('span', null, r, b.n);
    node('small', null, s, b.info + ' · ' + b.boards + ' tábua(s), ' + b.nails + ' pregos' + (why ? ' · ' + why : ''));
    const btn = node('button', null, r, 'Montar');
    btn.disabled = !!why;
    btn.onclick = () => performance.now() - openedAt > 400 && construct(kind);
  }
}
