'use strict';
// Salvar e continuar a partida (localStorage)

const SAVE_KEY = 'uq_save';
let loaded = false;
const PLAYER =
  'x z yaw hp food water hands wear kills st inf bleed run sneak sleep scratch sprain base rep seen cida bento books hordeDay hordeLeft hordeSide ev'.split(
    ' ',
  );

function snapshot() {
  return {
    v: 1,
    lay: 3,
    size: N,
    day,
    keys: allKeys,
    time,
    spawnT,
    camYaw,
    player: Object.fromEntries(PLAYER.map((k) => [k, P[k]])),
    // posição só de quem você arrastou: o resto fica onde o mundo manda
    conts: conts.map(({ key, x, z, hp, items, moved }) => ({
      key,
      hp,
      items,
      ...(moved && { x, z }),
    })),
    doors: doors.map((o) => ({
      at: o.x + ',' + o.z,
      planks: (o.plankM || []).map((p) => [p.position.z, p.rotation.z]),
      curtain: o.curtain ? Math.sign(o.curtain.position.z) : 0,
      open: o.open,
      broken: o.broken,
      hp: o.hp,
    })),
    people: alive().map((s) => ({
      name: s.name,
      x: s.x,
      z: s.z,
      home: s.home,
      hp: s.hp,
      mood: s.mood,
      bad: s.bad,
      look: s.look,
      weapon: s.weapon,
      shirt: s.shirt,
      credit: s.credit,
      items: s.items,
      met: s.met,
      hello: s.hello,
      gift: s.gift,
      stage: s.stage,
    })),
    traps: traps.map(({ x, z, uses, kind }) => ({ x, z, uses, kind })),
    gen: { fuel: gen.fuel, on: gen.on },
    builds: builds.map(({ build, x, z, horiz, hp, open }) => ({ build, x, z, horiz, hp, open })),
    drops: drops.map(({ it, x, z }) => ({ it, x, z })),
    zombies: zombies
      .filter((q) => !q.dead && !q.ghost) // o seu antigo eu é guardado à parte
      .map((q) => ({
        x: q.x,
        z: q.z,
        hp: q.hp,
        down: q.down,
        yaw: q.m.g.rotation.y,
        shirt: q.shirt,
        horde: q.horde,
      })),
  };
}
function saveGame() {
  // no meio do agarrão ou arrastando móvel fica o último ponto salvo
  if (TESTING || !running || (grab && !grab.eating) || P.drag) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot()));
  } catch (e) {}
}
function readSave() {
  if (TESTING) return null;
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    return s && s.v === 1 ? s : null;
  } catch (e) {
    return null;
  }
}
function clearSave() {
  if (TESTING) return;
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {}
}
/* partida de antes das casas novas: ficam você, seus itens e o dia; o bairro é outro */
function restoreOld(s) {
  day = s.day;
  time = s.time;
  const { x, z, yaw, seen, base, ...mine } = s.player;
  Object.assign(P, mine);
  P.ev = newEvents(day);
  refreshLook();
  marks();
  loaded = true;
}
// aplica o save por cima de um mundo recém-criado por reset()
function restore(s) {
  if (s.lay != 3) return restoreOld(s);
  day = s.day;
  time = s.time;
  spawnT = s.spawnT;
  camYaw = s.camYaw;
  Object.assign(P, s.player);
  // partida de antes dos acontecimentos: o sorteio começa a valer hoje
  if (!s.player.ev) P.ev = newEvents(day);
  restoreCrates(s.conts);
  for (const o of [...conts]) {
    const c = s.conts.find((c) => c.key === o.key);
    if (!c) {
      if (!s.keys.includes(o.key)) continue; // móvel que ainda não existia nesse save
      S.remove(o.g);
      solids.splice(solids.indexOf(o), 1);
      conts.splice(conts.indexOf(o), 1);
      continue;
    }
    Object.assign(o, { hp: c.hp, items: c.items });
    if (c.x != null) {
      Object.assign(o, { x: c.x, z: c.z, moved: true });
      o.g.position.set(c.x, 0, c.z);
    }
  }
  for (const o of [...doors]) {
    const d = s.doors.find((d) => d.at == o.x + ',' + o.z);
    if (!d) continue;
    d.planks.forEach(([z, tilt]) => addPlank(o, z, tilt));
    o.planks = d.planks.length;
    if (d.curtain) hangSheet(o, d.curtain);
    o.open = d.open;
    if (o.leaf) o.leaf.rotation.y = doorAngle(o);
    if (d.broken) breakOpening(o);
    o.hp = d.hp;
  }
  // partida do mapa menor: o que está no chão da parte nova continua lá
  const old = s.size || 48;
  [...drops].filter((d) => Math.abs(d.x) <= old && Math.abs(d.z) <= old).forEach(unDrop);
  for (const d of s.drops) {
    dropItem(d.it, d.x, d.z);
    const added = drops[drops.length - 1];
    Object.assign(added, { x: d.x, z: d.z });
    added.m.position.set(d.x, 0.05, d.z);
  }
  if (s.gen) {
    gen.fuel = s.gen.fuel;
    setGen(s.gen.on);
    for (const t of s.traps) addTrap(t.x, t.z, t.uses, t.kind);
  } else {
    // partida salva antes da atualização: repõe o que é essencial pras novidades
    dropItem(mk('galao'), -10, 12);
    dropItem(mk('isqueiro'), -9, -9);
  }
  for (const b of s.builds || []) addBuild(b.build, b.x, b.z, b.horiz, b.hp, b.open);
  zombies.forEach((q) => S.remove(q.m.g));
  zombies = [];
  for (const z of s.zombies) {
    spawnZ(false, z.shirt);
    const q = zombies[zombies.length - 1];
    Object.assign(q, { x: z.x, z: z.z, hp: z.hp, down: z.down, horde: z.horde });
    q.m.g.position.set(z.x, 0, z.z);
    q.m.g.rotation.y = z.yaw;
  }
  if (s.people) {
    survivors.forEach((p) => S.remove(p.m.g));
    survivors = [];
    for (const p of s.people.map(catchUpCida)) addSurvivor(p).met = p.met;
    // partida salva antes de o morador existir: ele chega agora
    for (const id in RESIDENTS) if (!s.player[id]) addResident(id);
  }
  for (const o of conts) if (o.show) restock(o);
  makeGrid();
  refreshLook();
  marks();
  loaded = true;
}
/* jogo novo: apaga, monta o mapa limpo e passa pela abertura */
function newGame() {
  clearSave();
  rebuild(() => showIntro(start));
}
function newButton() {
  const fresh = $('new');
  let sure = false;
  fresh.hidden = false;
  fresh.textContent = 'Novo jogo';
  fresh.onclick = () => {
    if (!sure) {
      sure = true;
      fresh.textContent = 'Apagar o jogo salvo? Toque de novo';
      return;
    }
    fresh.hidden = true;
    newGame();
  };
}
function setupMenu() {
  const s = readSave();
  if (!s) {
    $('go').textContent = 'Novo jogo';
    $('go').onclick = () => showIntro(start);
    return;
  }
  $('go').textContent = 'Continuar (dia ' + s.day + ')';
  $('go').onclick = () => {
    $('new').hidden = true;
    try {
      restore(s);
    } catch (e) {
      console.error(e);
      clearSave();
      reset();
    }
    start();
  };
  newButton();
}
/* do pause pro menu, sem recarregar o mapa */
function backToMenu() {
  saveGame();
  resume();
  closePanel();
  cancelPlacing();
  running = false;
  document.body.classList.add('menu');
  $('screen').style.display = '';
  menuView('vHome');
  $('go').textContent = 'Continuar (dia ' + day + ')';
  $('go').onclick = () => {
    $('screen').style.display = 'none';
    document.body.classList.remove('menu');
    running = true;
  };
  newButton();
}
addEventListener('pagehide', saveGame);
document.addEventListener('visibilitychange', () => document.hidden && saveGame());
