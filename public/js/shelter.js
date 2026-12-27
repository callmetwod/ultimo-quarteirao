'use strict';
// Fogão, barril de chuva, gerador, armadilhas e casa base

const HOUSES = [
  { x0: -16, x1: -5, z0: -15, z1: -6 },
  { x0: 5, x1: 16, z0: -14, z1: -5 },
  { x0: 6, x1: 17, z0: 7, z1: 16 },
  { x0: -13, x1: -8, z0: 8, z1: 13 },
  { x0: -30, x1: -19, z0: -28, z1: -20, name: 'Mercado' },
  { x0: 20, x1: 27, z0: -28, z1: -22, name: 'Farmácia' },
  { x0: 18, x1: 27, z0: 20, z1: 28, name: 'Delegacia' },
  { x0: -30, x1: -19, z0: 16, z1: 25 },
  { x0: 34, x1: 41, z0: -12, z1: -6, name: 'Posto' },
  { x0: -46, x1: -33, z0: -18, z1: -9, name: 'Escola' },
  { x0: -45, x1: -36, z0: 10, z1: 17, name: 'Oficina' },
  { x0: -24, x1: -13, z0: 36, z1: 45 },
  { x0: 6, x1: 17, z0: 36, z1: 45 },
  { x0: 22, x1: 33, z0: 36, z1: 45 },
  { x0: -44, x1: -33, z0: 36, z1: 45 },
  { x0: -18, x1: -7, z0: -45, z1: -36 },
  { x0: 6, x1: 17, z0: -45, z1: -36 },
  { x0: 33, x1: 44, z0: 17, z1: 26 },
];
const houseAt = (x, z) => HOUSES.findIndex((h) => x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1);
const inBase = () => P.base !== null && houseAt(P.x, P.z) === P.base;
const baseCenter = () => {
  const h = HOUSES[P.base];
  return { x: (h.x0 + h.x1) / 2, z: (h.z0 + h.z1) / 2 };
};

let fixtures = [],
  traps = [],
  gen = null,
  lamp = null,
  genT = 0;
// a luz da rua dura até um dia sorteado; o gerador só alimenta a casa do abrigo, que fica do lado dele
const powered = (o) => powerOn() || !!(gen && gen.on && houseAt(o.x, o.z) === 0);

function fixture(fix, x, z, size) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  S.add(g);
  const o = solid({ fix, x, z, hw: size / 2, hd: size / 2, g, sight: true });
  fixtures.push(o);
  return o;
}
function stove(x, z, face) {
  const g = fixture('stove', x, z, 0.8).g;
  g.rotation.y = face;
  box(0.8, 0.86, 0.6, 0xd2d2ca, 0, 0.43, 0, g);
  box(0.84, 0.06, 0.64, 0x8d8a80, 0, 0.89, 0, g);
  box(0.84, 0.28, 0.08, 0xd2d2ca, 0, 1.04, -0.28, g);
  box(0.6, 0.4, 0.02, 0x2a2d31, 0, 0.38, 0.31, g);
  box(0.5, 0.04, 0.05, 0xb8bec4, 0, 0.63, 0.33, g);
  for (let i = 0; i < 4; i++) box(0.05, 0.05, 0.04, 0x17181a, -0.24 + i * 0.16, 0.76, 0.32, g);
  for (const a of [-0.2, 0.2]) cyl(0.12, 0.12, 0.05, 0x22262a, a, 0.93, 0, g, 8);
  box(0.24, 0.14, 0.24, 0x55595e, 0.2, 1.02, 0, g);
  bake(g);
}
function buildShelter() {
  traps = [];
  for (const [x, z] of [
    [-17, -16],
    [17.3, -6],
    [5, 12],
  ]) {
    const g = fixture('barrel', x, z, 0.8).g;
    cyl(0.38, 0.34, 0.95, 0x35586b, 0, 0.48, 0, g, 10);
    cyl(0.33, 0.33, 0.02, 0x6fb7e0, 0, 0.95, 0, g, 10);
    for (const y of [0.14, 0.5, 0.86]) cyl(0.39, 0.39, 0.05, 0x23343f, 0, y, 0, g, 10);
    box(0.06, 0.06, 0.14, 0xb8bec4, 0, 0.22, 0.4, g);
    bake(g);
  }
  RADIOS.forEach(([x, z, face]) => radioSet(x, z, face));
  gen = Object.assign(fixture('gen', -17, -2, 0.9), { fuel: 0, on: false });
  box(0.9, 0.5, 0.55, 0xb9862f, 0, 0.35, 0, gen.g);
  box(0.4, 0.2, 0.4, 0x22262a, -0.15, 0.7, 0, gen.g);
  for (const x of [-0.5, 0.5]) box(0.05, 0.8, 0.6, 0x2e3236, x, 0.45, 0, gen.g);
  box(1.05, 0.05, 0.05, 0x2e3236, 0, 0.86, -0.28, gen.g);
  box(0.24, 0.2, 0.03, 0x2a2d31, 0.22, 0.38, 0.29, gen.g);
  box(0.06, 0.06, 0.02, 0x3f8f55, 0.16, 0.42, 0.31, gen.g);
  cyl(0.06, 0.06, 0.3, 0x55595e, 0.3, 0.7, -0.1, gen.g, 6);
  bake(gen.g);
  lamp = new THREE.PointLight(0xffc878, 0, 11);
  lamp.position.set(-8, 2.1, -8);
  S.add(lamp);
}

function setGen(on) {
  gen.on = on && gen.fuel > 0;
  if (lamp) lamp.intensity = gen.on ? 1.1 : 0;
}
function useGen() {
  const can = P.hands.find((i) => i && i.id == 'galao');
  if (can) {
    removeFromMe(can);
    gen.fuel = Math.min(200, gen.fuel + 100);
    snd('pick', 0.8, 0.6);
    say('Gerador abastecido');
    refreshLook();
  } else if (gen.fuel <= 0) say('Sem combustível. Procure um galão de gasolina');
  else {
    setGen(!gen.on);
    snd('equip', 0.8, 0.6);
    say(gen.on ? 'Gerador ligado: tem luz e geladeira, mas faz barulho' : 'Gerador desligado');
  }
}
const lighter = () => carried().find((i) => i.id == 'isqueiro');
const RECIPES = [
  { out: 'agua', need: ['suja'], info: 'ferve a água da chuva' },
  { out: 'arrozc', need: ['arroz', 'agua'], give: ['garrafa'] },
  { out: 'feijaoq', need: ['feijao'] },
  {
    out: 'prato',
    need: ['arroz', 'feijao', 'agua'],
    give: ['garrafa'],
    info: 'o que mais sustenta',
  },
];
/* os itens que a receita vai gastar, ou null se faltar algum */
function ingredients(r) {
  const left = carried(),
    used = r.need.map((id) => {
      const i = left.findIndex((it) => it.id == id);
      return i < 0 ? null : left.splice(i, 1)[0];
    });
  return used.every(Boolean) ? used : null;
}
function cook(r) {
  const fire = lighter(),
    used = ingredients(r);
  if (!fire) return say('Precisa de um isqueiro com você');
  if (!used) return say('Faltam ingredientes');
  used.forEach(removeFromMe);
  if (--fire.uses <= 0) removeFromMe(fire);
  for (const id of [r.out, ...(r.give || [])]) {
    const it = mk(id);
    if (!take(it)) dropItem(it, P.x, P.z);
  }
  snd('cloth', 0.5, 0.6);
  noise(3);
  say(r.out == 'agua' ? 'Água fervida' : 'Preparou: ' + D[r.out].n);
  refreshLook();
  saveGame();
}
function openCook() {
  closePanel();
  openedAt = performance.now();
  drawCook();
}
function drawCook() {
  const p = $('panel'),
    fire = lighter(),
    have = carried().map((i) => i.id);
  p.style.display = 'block';
  p.innerHTML = '';
  const head = node('h2', null, p, 'Cozinhar');
  node('button', null, head, 'Fechar').onclick = () =>
    performance.now() - openedAt > 400 && closePanel();
  node(
    'small',
    'note',
    p,
    fire ? 'Isqueiro: ' + fire.uses + ' uso(s)' : 'Falta um isqueiro com você',
  );
  for (const r of RECIPES) {
    const row = node('div', 'it recipe', p);
    node('img', null, row).src = thumb(r.out);
    const txt = node('span', null, row, D[r.out].n),
      d = D[r.out];
    node(
      'small',
      null,
      txt,
      [d.food ? 'fome +' + d.food : '', d.drink ? 'sede +' + d.drink : '', r.info || '']
        .filter(Boolean)
        .join(' · '),
    );
    const list = node('small', 'need', txt),
      pool = [...have];
    for (const id of r.need) {
      const i = pool.indexOf(id);
      if (i >= 0) pool.splice(i, 1);
      node('i', i < 0 ? 'no' : 'ok', list, (i < 0 ? '✗ ' : '✓ ') + D[id].n);
    }
    const b = node('button', null, row, 'Cozinhar');
    b.disabled = !fire || !ingredients(r);
    b.onclick = () => {
      if (performance.now() - openedAt < 400) return;
      cook(r);
      drawCook();
    };
  }
}
/* troca uma garrafa vazia por uma cheia; devolve se deu */
function fillBottle(id, text) {
  const bottle = carried().find((i) => i.id == 'garrafa');
  if (!bottle) return void say('Precisa de uma garrafa vazia');
  removeFromMe(bottle);
  const it = mk(id);
  if (!take(it)) dropItem(it, P.x, P.z);
  snd('pick', 0.6, 0.7);
  say(text);
  refreshLook();
  return true;
}
/* barril: tem fim, e só a chuva enche de novo */
function fillRain(o) {
  const n = fixtures.filter((f) => f.fix == 'barrel').indexOf(o),
    left = P.ev.barrels;
  if (!left[n]) return say('O barril secou. Espere chover');
  if (fillBottle('suja', 'Água da chuva. Ferva antes de beber')) left[n]--;
}
/* uma em cada três corre, sorteadas por partida. A do abrigo sempre começa seca */
const tapRuns = (o) => houseAt(o.x, o.z) != 0 && speck(o.x, o.z, P.ev.seed) < 0.34;
/* torneira: água limpa enquanto a rua ainda tem */
function fillTap(o) {
  if (!waterOn()) return say('A torneira está seca');
  if (!tapRuns(o)) return say('Esta aqui já secou. Tente em outra casa');
  fillBottle('agua', 'Água limpa. Aproveite enquanto a rua tem');
}

function addTrap(x, z, uses, kind = 'trap') {
  const g = buildMesh(kind, x, z, true);
  S.add(g);
  traps.push({ x, z, uses: uses ?? (kind == 'cans' ? 8 : 4), kind, m: g, cd: 0 });
}
/* de que lado veio o barulho, pra quem está olhando a tela */
function whichSide(o) {
  const dx = o.x - P.x,
    dz = o.z - P.z,
    a = Math.atan2(
      dx * Math.cos(camYaw) - dz * Math.sin(camYaw),
      dx * Math.sin(camYaw) + dz * Math.cos(camYaw),
    );
  if (Math.abs(a) < 0.8) return 'à frente';
  if (Math.abs(a) > 2.35) return 'atrás de você';
  return a > 0 ? 'à esquerda' : 'à direita';
}
const trapKit = () => {
  const have = carried();
  return have.some((i) => i.id == 'martelo') && have.find((i) => i.id == 'pregos' && i.uses >= 3);
};
function trapsTick(dt) {
  for (let i = traps.length - 1; i >= 0; i--) {
    const t = traps[i];
    t.cd -= dt;
    if (t.cd > 0) continue;
    const on = (o) => Math.hypot(o.x - t.x, o.z - t.z) < 0.45;
    const q = zombies.find((q) => !q.dead && on(q));
    if (t.kind == 'cans') {
      if (!q) continue;
      say('O alarme de latas tocou ' + whichSide(t));
      noise(8, t.x, t.z);
      t.cd = 5;
    } else if (q) {
      q.hp -= 40;
      q.stun = 1.5;
      if (q.hp <= 0) kill(q);
    } else if (!P.sneak && on(P) && moveNow.v > 0) {
      P.hp -= 8;
      P.bleed = true;
      say('Você pisou na própria armadilha');
    } else continue;
    if (t.kind != 'cans') t.cd = 2;
    snd(t.kind == 'cans' ? 'crack' : 'bang', near(t, t.kind == 'cans' ? 40 : 18));
    if (--t.uses <= 0) {
      S.remove(t.m);
      traps.splice(i, 1);
    }
  }
}
function shelterTick(dt) {
  trapsTick(dt);
  buildTick(dt);
  if (!gen.on) return;
  gen.fuel = Math.max(0, gen.fuel - dt * 0.35);
  if (!gen.fuel) {
    setGen(false);
    say('O gerador ficou sem combustível');
  } else if ((genT -= dt) <= 0) {
    genT = 2;
    din(0.6);
    noise(17, gen.x, gen.z);
  }
}
function markBase() {
  const h = houseAt(P.x, P.z);
  if (h < 0) return;
  P.base = h;
  say('Esta casa agora é sua base: zumbis não surgem por perto');
}

// reforço: consertar e arrancar tábuas
const crowbar = () => P.hands.some((i) => i && i.id == 'pedecabra');
const canRepair = (o) => o.planks > 0 && o.hp < 60 && trapKit();
function pryPlank(o) {
  o.planks--;
  o.g.remove(o.plankM.pop());
  if (!o.planks) o.hp = o.type == 'door' ? 90 : 35;
  dropItem(mk('tabua'), P.x, P.z);
  snd('crack', 0.7);
  noise(8);
  makeGrid();
  say('Tábua arrancada');
}
function repair(o) {
  const nails = trapKit();
  if (--nails.uses <= 0) removeFromMe(nails);
  o.hp = 60;
  snd('hammer', 0.9);
  din(0.8);
  noise(10);
  say('Barricada consertada');
}
