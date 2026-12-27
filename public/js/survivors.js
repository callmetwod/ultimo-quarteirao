'use strict';
// Sobreviventes: amigáveis, hostis, reputação e troca

const VALUE = {
  agua: 5,
  garrafa: 1,
  suja: 2,
  refri: 3,
  barra: 3,
  maca: 3,
  marmita: 8,
  feijao: 6,
  feijaoq: 7,
  arroz: 4,
  arrozc: 7,
  prato: 15,
  atadura: 6,
  kit: 18,
  faca: 8,
  martelo: 8,
  taco: 12,
  pedecabra: 14,
  machado: 20,
  pregos: 6,
  isqueiro: 6,
  galao: 18,
  tabua: 4,
  lencol: 4,
  cargo: 10,
  jeans: 3,
  jaqueta: 14,
  moletom: 8,
  luvas: 6,
  escolar: 12,
  trilha: 28,
  pistola: 40,
  espingarda: 45,
  municao: 8,
  cartucho: 8,
};
const NAMES = [
  'Caio',
  'Bia',
  'Renan',
  'Dona Lurdes',
  'Tiago',
  'Jussara',
  'Nando',
  'Wesley',
  'Jéssica',
  'Seu Arnaldo',
  'Maicon',
  'Larissa',
  'Toninho',
];
const WOMEN = [
  'Bia',
  'Dona Cida',
  'Dona Lurdes',
  'Jussara',
  'Dona Marta',
  'Jéssica',
  'Cida',
  'Larissa',
];
/* um nome que ninguém vivo esteja usando */
const freeName = () => pick(NAMES.filter((n) => !alive().some((s) => s.name == n)));
let survivors = [],
  trading = null;

const valueOf = (it) => (spoiled(it) ? 1 : VALUE[it.id] || 1);
const sellValue = (it) => Math.max(1, Math.floor(valueOf(it) * 0.7));
// quem já machucou gente boa não é mais bem recebido
const outcast = () => P.rep <= -2;
const alive = () => survivors.filter((s) => !s.dead);
/* moradores fixos, os mesmos dos vídeos. A chave marca no save que já entraram na partida */
const RESIDENTS = {
  cida: {
    name: 'Dona Cida',
    look: 4,
    shirt: 0x7a4a86,
    x: 9,
    z: 10,
    weapon: 'martelo',
    hello: 'Ô, menino! Fecha essa porta. Toma, leva essa marmita.',
    gift: 'marmita',
    stock: ['atadura', 'kit', 'arroz', 'agua'],
  },
  bento: {
    name: 'Seu Bento',
    look: 9,
    shirt: 0x5d6b7a,
    x: -96,
    z: -6,
    weapon: 'taco',
    hello: 'Chega mais, uai. Aqui é na troca. Fiado só amanhã.',
    stock: ['marmita', 'feijao', 'agua', 'pregos', 'galao', 'trilha', 'pedecabra'],
  },
};
/* a Dona Cida acompanha os vídeos: muda de lugar, de fala e de cara no dia em que cada um sai.
   Vale a última fase cuja data já chegou. Episódio novo = fase nova no fim */
const CIDA_STAGES = [
  { from: '2026-12-26', bandage: true }, // ep. 1: escondendo o braço, ainda em casa
  {
    from: '2026-12-27', // ep. 2: o Bento abriu, ela está na venda
    x: -99,
    z: -8,
    bandage: true,
    hello: 'Meu remédio de pressão ficou lá em casa... Cê busca pra mim?',
  },
  {
    from: '2026-12-28', // ep. 3: a febre começou
    x: -93,
    z: -7,
    bandage: true,
    fever: true,
    hello: 'Tem um Fusca ali fora. É só a febre, menino. Já passa.',
  },
];
const cidaStage = () => Math.max(1, CIDA_STAGES.filter((s) => s.from <= today()).length);
/* partida salva antes de um episódio novo: ela amanhece na fase certa. Hostil continua hostil */
function catchUpCida(p) {
  const stage = cidaStage();
  if (p.name != RESIDENTS.cida.name || (p.stage || 1) == stage) return p;
  const { x, z, hello } = { ...RESIDENTS.cida, ...CIDA_STAGES[stage - 1] };
  return { ...p, x, z, hello, stage, home: { x, z }, met: false };
}
const resident = (name) => Object.values(RESIDENTS).some((r) => r.name == name);
function addResident(id) {
  const { stock, ...data } = RESIDENTS[id];
  if (id == 'cida') {
    const { x = data.x, z = data.z, hello = data.hello } = CIDA_STAGES[cidaStage() - 1];
    Object.assign(data, { x, z, hello, stage: cidaStage() });
  }
  P[id] = true; // só entra uma vez por partida: se morrer, não volta
  addSurvivor({ ...data, items: stock.map(mk) });
}
function addSurvivor(data) {
  const s = Object.assign(
    {
      name: freeName(),
      hp: 100,
      mood: 'friendly',
      weapon: 'faca',
      items: [],
      credit: 0,
      shirt: pick([0x2f6f8f, 0xa8772f, 0x5d7d3a, 0x7a4a86]),
      bad: false,
      look: Math.floor(Math.random() * 1000),
      dead: 0,
    },
    data,
  );
  s.home = s.home || { x: s.x, z: s.z };
  // save antigo: quem era "Saqueador" ganha um nome comum
  if (s.name == 'Saqueador') Object.assign(s, { name: freeName(), bad: true });
  Object.assign(s, { path: [], think: 0, cd: 0, stun: 0, wind: 0, seen: 0, ph: 0, met: false });
  dressSurvivor(s);
  survivors.push(s);
  return s;
}
/* gente comum: amigo e inimigo se vestem do mesmo jeito, não dá pra saber pela cara */
function dressSurvivor(s) {
  const n = s.look,
    woman = WOMEN.includes(s.name),
    old = /^(Dona|Seu)/.test(s.name),
    hair = old ? 0x8a857c : [0x2a1b10, 0x17130f, 0x6a4a28, 0x3b2618][n % 4],
    shorts = !old && n % 3 == 0,
    was = s.m,
    look = s.name == RESIDENTS.cida.name ? CIDA_STAGES[cidaStage() - 1] : {};
  s.m = person({
    skin: look.fever ? 0xb3a58c : [0xb98463, 0x8a5a3c, 0xd2a07a, 0x6b4430][(n >> 2) % 4],
    bandage: look.bandage,
    shirt: s.shirt,
    stripes: n % 5 == 1 ? 0xe8e4d8 : null,
    tank: !old && n % 7 == 3,
    pants: shorts
      ? [0x3d5a80, 0x2c2f36, 0x66704a, 0x8a2f26][n % 4]
      : [0x2c2f36, 0x303b52, 0x4a4a3c][n % 3],
    shorts,
    sandals: shorts || n % 4 == 1,
    boot: [0x3b2c1f, 0x2b2b2e, 0x8a8a8a][n % 3],
    hair,
    brow: hair,
    longHair: woman,
    beard: !woman && n % 2 ? hair : null,
    cap: !woman && n % 6 == 2 ? [0x2f5d7c, 0x8a2f26, 0x23201c][n % 3] : null,
    sleeves: n % 4 == 2,
  });
  if (was) {
    s.m.g.rotation.copy(was.g.rotation);
    dispose(was);
  }
  if (s.weapon) putInHand(s.m.arms[0], s.weapon);
  s.m.g.position.set(s.x, 0, s.z);
}
function turnHostile(s) {
  if (s.mood == 'hostile') return;
  s.mood = 'hostile';
  s.seen = 8;
  if (trading === s) closePanel();
}
function spawnSurvivors() {
  survivors = [];
  Object.keys(RESIDENTS).forEach(addResident);
  addSurvivor({
    name: 'Dona Marta',
    x: 11,
    z: 11,
    weapon: 'martelo',
    items: ['atadura', 'arroz', 'agua', 'pregos', 'kit', 'escolar'].map(mk),
  });
  addSurvivor({
    name: 'Zeca',
    x: 4,
    z: -2,
    weapon: 'taco',
    items: ['barra', 'isqueiro', 'refri'].map(mk),
  });
  addSurvivor({
    name: freeName(),
    bad: true,
    x: 17,
    z: -2,
    mood: 'hostile',
    weapon: 'faca',
    shirt: 0x2b2b2b,
    items: ['feijao', 'atadura', 'galao'].map(mk),
  });
}
// arma de fogo, munição, silenciador e livro só se acham procurando: viajante não carrega
const travelerItems = () =>
  Object.keys(VALUE).filter(
    (id) => !D[id].gun && !D[id].book && !['municao', 'cartucho', 'silenciador'].includes(id),
  );
// gente nova chega de tempos em tempos
function newSurvivor() {
  if (alive().filter((s) => !resident(s.name)).length >= 3) return;
  for (let i = 0; i < 40; i++) {
    // aparece a uma boa distância, mas não do outro lado do mapa
    const x = Math.round(clamp(P.x + rnd(-55, 55), 2 - N, N - 2)),
      z = Math.round(clamp(P.z + rnd(-55, 55), 2 - N, N - 2));
    if (Math.hypot(x - P.x, z - P.z) < 16 || indoor(x, z) || grid[cell(z) * G + cell(x)]) continue;
    const bad = Math.random() < 0.45;
    addSurvivor({
      bad,
      x,
      z,
      mood: bad || outcast() ? 'hostile' : 'friendly',
      weapon:
        bad && Math.random() < 0.4 ? 'pistola' : pick(['faca', 'taco', 'martelo', 'pedecabra']),
      items: [0, 1, 2, 3].map(() => mk(pick(travelerItems()))).filter((it) => !it.inv),
    });
    return;
  }
}

function hurtSurvivor(s, dmg, byPlayer) {
  s.hp -= dmg;
  s.stun = 0.4;
  const wasFriendly = s.mood == 'friendly';
  if (byPlayer && wasFriendly) {
    P.rep--;
    speech(s.name, 'Tá maluco?! Vai pagar por isso!');
    turnHostile(s);
    if (outcast()) alive().forEach(turnHostile);
  }
  if (s.hp > 0 || s.dead) return;
  s.dead = 0.001;
  if (byPlayer && !wasFriendly && !s.bad) P.rep--;
  s.items.forEach((it) => dropItem(it, s.x, s.z));
  if (s.weapon) dropItem(mk(s.weapon), s.x, s.z);
  if (s.weapon == 'pistola') dropItem(Object.assign(mk('municao'), { uses: 6 }), s.x, s.z);
  s.items = [];
  s.turns = !byPlayer;
}
const WEAPON_HIT = { faca: 15, martelo: 13, taco: 17, pedecabra: 20 };
function strike(s) {
  P.hp -= (WEAPON_HIT[s.weapon] || 10) * (1 - protTotal(1) * 0.6);
  snd('hit', 0.9);
  flash();
  if (s.weapon == 'faca' && Math.random() < 0.5) P.bleed = true;
  if (navigator.vibrate) navigator.vibrate(120);
  wake('Acordou apanhando!');
}
function enemyShot(s, d) {
  s.cd = rnd(1.4, 2.2);
  gunshot(near(s, 30) * 0.8 + 0.15);
  noise(26, s.x, s.z);
  const chance = 0.6 - d * 0.03 - (moveNow.v > 0.1 ? 0.15 : 0) - (P.sneak ? 0.1 : 0);
  if (Math.random() > chance || grab) return;
  P.hp -= 24;
  P.bleed = true;
  blood(P.x, 1.2, P.z);
  shake(0.15);
  flash();
  wake('Acordou levando tiro!');
}
function moveTo(s, tx, tz, dt, speed, smash) {
  if ((s.think -= dt) <= 0) {
    s.think = rnd(0.6, 0.9);
    s.path = path(s.x, s.z, tx, tz, smash);
    shortcut(s);
  }
  if (!s.path.length) return false;
  const [x, z] = s.path[0],
    o = grid[cell(z) * G + cell(x)];
  if (o && breakable(o) && Math.hypot(x - s.x, z - s.z) < 1.3) {
    // gente abre porta destrancada, mas não atravessa barricada
    if (o.type == 'door' && !o.planks) {
      o.open = true;
      if (o.pair && !o.pair.planks) o.pair.open = true;
      snd('doorOpen', near(o, 18) * 0.7);
      makeGrid();
    } else s.path = [];
    return false;
  }
  if (Math.hypot(x - s.x, z - s.z) < 0.3) {
    s.path.shift();
    shortcut(s);
    return true;
  }
  steer(s, s.m.g, Math.atan2(x - s.x, z - s.z), speed, dt, 6);
  return true;
}
const facing = (s, o, dt) => turnTo(s.m.g, Math.atan2(o.x - s.x, o.z - s.z), dt, 8);

function survivorTick(s, dt) {
  const d = Math.hypot(P.x - s.x, P.z - s.z);
  s.cd -= dt;
  s.stun -= dt;
  s.seen -= dt;
  let arm = 0;
  // zumbis também vão atrás deles
  let threat = null;
  for (const q of zombies) {
    if (q.dead || q.down > 0) continue;
    const dist = Math.hypot(q.x - s.x, q.z - s.z);
    if (dist < 7 && !q.aware && !q.goal && sees(q, s)) q.goal = { x: s.x, z: s.z };
    if (dist < 1.2) {
      threat = q;
      if (q.stun <= 0 && q.cd <= 0) {
        q.cd = 1.6;
        hurtSurvivor(s, 12, false);
      }
    }
  }
  if (s.dead || s.stun > 0) return arm;
  if (s.mood == 'hostile' && d < (P.sneak ? 6 : 12) && sees(s, P)) {
    if (s.seen <= 0) speech(s.name, 'Larga tudo aí!');
    s.seen = 6;
  }
  if (threat) {
    facing(s, threat, dt);
    arm = -1.2;
    if (s.cd <= 0) {
      s.cd = 1.1;
      threat.hp -= D[s.weapon] ? D[s.weapon].dmg : 10;
      threat.stun = 0.5;
      snd('hit', near(s, 16) * 0.7);
      if (threat.hp <= 0) {
        threat.dead = 0.001; // não conta pro seu placar
        if (threat.ghost) ghostFell(threat);
      }
      arm = -2.2;
    }
  } else if (s.weapon == 'pistola' && s.mood == 'hostile' && s.seen > 0 && d < 12 && sees(s, P)) {
    // mira por um instante antes de atirar: correr ou sair da linha salva
    facing(s, P, dt);
    arm = -1.55;
    if (s.cd <= 0 && s.wind <= 0) s.wind = 0.9;
    if (s.wind > 0 && (s.wind -= dt) <= 0) enemyShot(s, d);
  } else if (s.wind > 0) {
    // levanta a arma antes de bater: dá tempo de se afastar ou empurrar
    facing(s, P, dt);
    arm = -2.4;
    if ((s.wind -= dt) <= 0 && d < 1.5 && !grab) strike(s);
  } else if (s.mood == 'hostile' && s.seen > 0) {
    if (d < 1.25) {
      facing(s, P, dt);
      if (s.cd <= 0) {
        s.cd = 1.7;
        s.wind = 0.5;
      }
    } else moveTo(s, P.x, P.z, dt, 2.2, true);
  } else if (s.mood == 'friendly' && d < 3.5 && sees(s, P)) {
    facing(s, P, dt);
    s.path = [];
    // um de cada vez: espera o outro terminar de falar
    if (!s.met && !talk) {
      s.met = true;
      speech(
        s.name,
        s.hello ||
          'Calma, não fui mordid' +
            (WOMEN.includes(s.name) ? 'a' : 'o') +
            '. Quer trocar alguma coisa?',
      );
      if (s.gift) dropItem(mk(s.gift), P.x, P.z);
      s.gift = null;
    }
  } else {
    if (!s.path.length && Math.random() < dt * 0.25) {
      s.goal = {
        x: clamp(s.home.x + rnd(-3, 3), 1 - N, N - 1),
        z: clamp(s.home.z + rnd(-3, 3), 1 - N, N - 1),
      };
      s.think = 0;
    }
    if (s.goal && !moveTo(s, s.goal.x, s.goal.z, dt, 0.8, false) && !s.path.length) s.goal = null;
  }
  return arm;
}
function survivorsTick(dt) {
  for (let i = survivors.length - 1; i >= 0; i--) {
    const s = survivors[i],
      { body, arms, g } = s.m;
    if (s.dead) {
      s.dead += dt;
      body.rotation.x = -Math.min(1.55, s.dead * 5);
      body.position.y = 0.12;
      // quem morre pros zumbis levanta como um deles
      if (s.turns && s.dead > 12) {
        // morador fixo levanta com a mesma roupa (a blusa roxa da Dona Cida)
        spawnZ(false, resident(s.name) ? s.shirt : null);
        Object.assign(zombies[zombies.length - 1], { x: s.x, z: s.z });
        dispose(s.m);
        survivors.splice(i, 1);
      } else if (s.dead > 30) {
        dispose(s.m);
        survivors.splice(i, 1);
      }
      continue;
    }
    const arm = survivorTick(s, dt);
    const moving = s.ph !== s.lastPh,
      gun = s.weapon == 'pistola';
    s.lastPh = s.ph;
    if (!moving) s.v = 0;
    gait(s.m, s.ph, { v: s.v || 0, k: moving ? Math.min(1, (s.v || 0) * 2) : 0 });
    // arm = 0 é andando solto; negativo é ombro levantado para bater ou mirar
    setArm(
      arms[0],
      arm || (moving ? Math.cos(s.ph) * 0.4 : -0.1),
      arm ? (gun ? 0 : -0.5) : -0.35,
      gun || !s.weapon ? undefined : arm < -2 ? -0.6 : arm ? 1.2 : 0.62,
    );
    setArm(arms[1], moving ? -Math.cos(s.ph) * 0.4 : 0, -0.25);
    g.position.set(s.x, 0, s.z);
  }
  if (trading && (trading.dead || Math.hypot(trading.x - P.x, trading.z - P.z) > 2.6)) closePanel();
}

function openTrade(s) {
  closePanel();
  trading = s;
  openedAt = performance.now();
  snd('bag', 0.4);
  show();
}
