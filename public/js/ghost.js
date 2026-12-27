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
    shirt: P.wear.torso && P.wear.torso.id == 'moletom' ? D.moletom.c : 0x66705c,
    items,
  });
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
  spawnZ(false, g.shirt);
  const q = zombies[zombies.length - 1];
  // se caiu colado em onde o jogo começa, ele já saiu andando um pouco
  const [x, z] = Math.hypot(g.x - P.x, g.z - P.z) < 14 ? freeSpot(18) : [g.x, g.z];
  Object.assign(q, { x, z, hp: 160, ghost: g });
  q.m.g.position.set(x, 0, z);
}
/* chamado quando ele cai de vez */
function ghostFell(q) {
  const g = q.ghost;
  writeGhost(null);
  for (const it of g.items) dropItem(it, q.x, q.z);
  say(
    'Era ' +
      g.name +
      ', do dia ' +
      g.day +
      (g.items.length ? '. As coisas ficaram no chão.' : '. Não carregava nada.'),
  );
}
