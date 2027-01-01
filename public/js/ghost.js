'use strict';
// Quem morre volta: o personagem da partida passada anda por aí, com as suas coisas.

const GHOST_KEY = 'uq_ghost';
function readGhost() {
  if (TESTING) return null;
  try {
    return JSON.parse(localStorage.getItem(GHOST_KEY));
  } catch (e) {
    return null;
  }
}
function writeGhost(g) {
  if (TESTING) return;
  try {
    if (g) localStorage.setItem(GHOST_KEY, JSON.stringify(g));
    else localStorage.removeItem(GHOST_KEY);
  } catch (e) {}
}
/* na hora da morte: guarda onde foi e o que você carregava */
function leaveGhost() {
  const items = [
    ...P.hands,
    ...['back', 'torso', 'hands', 'sling', 'holster'].map((k) => P.wear[k]),
  ]
    .filter(Boolean)
    .concat(P.wear.legs ? P.wear.legs.inv || [] : []);
  writeGhost({
    x: +P.x.toFixed(1),
    z: +P.z.toFixed(1),
    day,
    name: playerName() || 'Você',
    wear: Object.fromEntries(
      ['torso', 'legs', 'hands', 'back'].map((k) => [k, P.wear[k] && P.wear[k].id]),
    ),
    items,
  });
}
/* o zumbi que era você: mesmo cabelo, barba e roupa, a mochila se tinha uma, e a marca em cima */
const GHOST_MARK = new THREE.MeshBasicMaterial({ color: 0xf4b62c });
function dressGhost(q) {
  const g = q.ghost,
    // mortes guardadas antes disso não têm a roupa: sobra a mochila, que está entre os itens
    wear = g.wear || {
      legs: 'jeans',
      back: (g.items.find((i) => D[i.id].wear == 'back') || {}).id,
    },
    back = wear.back;
  dispose(q.m);
  q.m = person({
    ...playerLook(wear),
    zombie: true,
    skin: 0x8f9480,
    pack: back ? [D[back].c, packSize(back)] : null,
  });
  q.mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), GHOST_MARK);
  q.mark.position.y = 2.2;
  q.mark.scale.y = 1.6;
  q.m.g.add(q.mark);
}
/* "perto do Mercado", "a 40 m a oeste"... */
function ghostWhere(g) {
  const near_ = HOUSES.filter((h) => h.name && !/^Casa/.test(h.name))
    .map((h) => [h.name, Math.hypot((h.x0 + h.x1) / 2 - g.x, (h.z0 + h.z1) / 2 - g.z)])
    .sort((a, b) => a[1] - b[1])[0];
  return near_ && near_[1] < 30 ? 'perto de: ' + near_[0] : 'onde você caiu';
}
function spawnGhost() {
  const g = readGhost();
  if (!g || zombies.some((q) => q.ghost)) return;
  spawnZ(false);
  const q = zombies[zombies.length - 1];
  // se caiu colado em onde o jogo começa, ele já saiu andando um pouco
  const [x, z] = Math.hypot(g.x - P.x, g.z - P.z) < 14 ? freeSpot(18) : [g.x, g.z];
  Object.assign(q, { x, z, hp: 160, ghost: g });
  dressGhost(q);
  q.m.g.position.set(x, 0, z);
}
/* chamado quando ele cai de vez */
function ghostFell(q) {
  const g = q.ghost;
  writeGhost(null);
  // a mochila e a marca saem dele: os itens passam a estar no chão
  q.m.g.remove(q.mark);
  if (q.m.pack) q.m.pack.visible = false;
  for (const it of g.items) dropItem(it, q.x, q.z);
  say(
    'Era ' +
      g.name +
      ', do dia ' +
      g.day +
      (g.items.length ? '. As coisas ficaram no chão.' : '. Não carregava nada.'),
  );
}
