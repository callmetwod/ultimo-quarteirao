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
};
const NAMES = ['Caio', 'Bia', 'Renan', 'Dona Lurdes', 'Tiago', 'Jussara', 'Nando'];
let survivors = [],
  trading = null;

const valueOf = (it) => (spoiled(it) ? 1 : VALUE[it.id] || 1);
const sellValue = (it) => Math.max(1, Math.floor(valueOf(it) * 0.7));
const alive = () => survivors.filter((s) => !s.dead);
// quem já machucou gente boa não é mais bem recebido
const outcast = () => P.rep <= -2;

function addSurvivor(data) {
  const s = Object.assign(
    {
      name: pick(NAMES),
      hp: 100,
      mood: 'friendly',
      weapon: 'faca',
      items: [],
      credit: 0,
      shirt: pick([0x2f6f8f, 0xa8772f, 0x5d7d3a, 0x7a4a86]),
      dead: 0,
    },
    data,
  );
  s.home = s.home || { x: s.x, z: s.z };
  Object.assign(s, { path: [], think: 0, cd: 0, stun: 0, wind: 0, seen: 0, ph: 0, met: false });
  if (s.mood == 'hostile') s.masked = true;
  dressSurvivor(s);
  survivors.push(s);
  return s;
}
// lenço vermelho: dá pra reconhecer de longe quem quer te matar
function markHostile(s) {
  if (s.masked) return;
  s.masked = true;
  dressSurvivor(s);
}
/* cada nome tem sempre a mesma cara */
function dressSurvivor(s) {
  const n = [...s.name].reduce((a, c) => a + c.charCodeAt(0), 0),
    woman = ['Bia', 'Dona Lurdes', 'Jussara', 'Dona Marta'].includes(s.name),
    hair = s.name.startsWith('Dona') ? 0x8a857c : [0x2a1b10, 0x3b2618, 0x6a4a28, 0x17130f][n % 4],
    raider = s.name == 'Saqueador',
    old = s.m;
  s.m = person({
    skin: [0xb98463, 0x9a6b4a, 0xc99a78, 0x7a5138][n % 4],
    shirt: s.shirt,
    pants: raider ? 0x4a4a3c : 0x2c2f36,
    hair,
    brow: hair,
    longHair: woman,
    beard: !woman && !raider && n % 2 ? hair : null,
    cap: raider ? 0x222222 : null,
    gloves: raider ? 0x1c1a18 : null,
    mask: s.masked ? 0xb3261e : null,
    sleeves: raider || n % 3 > 0,
  });
  if (old) {
    s.m.g.rotation.copy(old.g.rotation);
    dispose(old);
  }
  if (s.weapon) putInHand(s.m.arms[0], s.weapon);
  s.m.g.position.set(s.x, 0, s.z);
}
function turnHostile(s) {
  if (s.mood == 'hostile') return;
  s.mood = 'hostile';
  s.seen = 8;
  markHostile(s);
  if (trading === s) closePanel();
}
function spawnSurvivors() {
  survivors = [];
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
    name: 'Saqueador',
    x: 17,
    z: -2,
    mood: 'hostile',
    weapon: 'faca',
    shirt: 0x2b2b2b,
    items: ['feijao', 'atadura', 'galao'].map(mk),
  });
}
// gente nova chega de tempos em tempos
function newSurvivor() {
  if (alive().length >= 3) return;
  for (let i = 0; i < 40; i++) {
    const x = Math.round(rnd(2 - N, N - 2)),
      z = Math.round(rnd(2 - N, N - 2));
    if (Math.hypot(x - P.x, z - P.z) < 16 || indoor(x, z) || grid[cell(z) * G + cell(x)]) continue;
    const bad = Math.random() < 0.45;
    addSurvivor({
      name: bad ? 'Saqueador' : pick(NAMES),
      x,
      z,
      mood: bad || outcast() ? 'hostile' : 'friendly',
      weapon:
        bad && Math.random() < 0.4 ? 'pistola' : pick(['faca', 'taco', 'martelo', 'pedecabra']),
      items: [0, 1, 2, 3].map(() => mk(pick(Object.keys(VALUE)))).filter((it) => !it.inv),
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
    say(s.name + ': Tá maluco?! Vai pagar por isso!');
    turnHostile(s);
    if (outcast()) alive().forEach(turnHostile);
  }
  if (s.hp > 0 || s.dead) return;
  s.dead = 0.001;
  if (byPlayer && !wasFriendly && s.name != 'Saqueador') P.rep--;
  s.items.forEach((it) => dropItem(it, s.x, s.z));
  if (s.weapon) dropItem(mk(s.weapon), s.x, s.z);
  if (s.weapon == 'pistola') dropItem(Object.assign(mk('municao'), { uses: 6 }), s.x, s.z);
  s.items = [];
  s.turns = !byPlayer;
}
const WEAPON_HIT = { faca: 15, martelo: 13, taco: 17, pedecabra: 20 };
function strike(s) {
  let prot = 0;
  for (const w of Object.values(P.wear)) if (w && D[w.id].prot) prot += D[w.id].prot;
  P.hp -= (WEAPON_HIT[s.weapon] || 10) * (1 - prot * 0.6);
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
  const chance = 0.6 - d * 0.03 - (walk ? 0.15 : 0) - (P.sneak ? 0.1 : 0);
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
      o.leaf.rotation.y = -1.7;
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
    if (s.seen <= 0) say(s.name + ': Larga tudo aí!');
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
      if (threat.hp <= 0) threat.dead = 0.001;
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
    if (!s.met) {
      s.met = true;
      say(s.name + ': Calma, não fui mordido. Quer trocar alguma coisa?');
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
        spawnZ(false);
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
    walkLegs(s.m, s.ph, moving ? Math.min(0.6, 0.15 + s.v * 0.22) : 0, 0);
    s.m.hips.position.y = HIP + (moving ? Math.abs(Math.cos(s.ph)) * 0.035 - 0.01 : 0);
    // arm = 0 é andando solto; negativo é ombro levantado para bater ou mirar
    setArm(
      arms[0],
      arm || (moving ? -Math.sin(s.ph) * 0.4 : -0.1),
      arm ? (gun ? 0 : -0.5) : -0.35,
      gun || !s.weapon ? undefined : arm < -2 ? -0.6 : arm ? 1.2 : 0.62,
    );
    setArm(arms[1], moving ? Math.sin(s.ph) * 0.4 : 0, -0.25);
    g.position.set(s.x, 0, s.z);
  }
  if (trading && (trading.dead || Math.hypot(trading.x - P.x, trading.z - P.z) > 2.6)) closePanel();
}

function openTrade(s) {
  closePanel();
  trading = s;
  openedAt = performance.now();
  showTrade();
}
function showTrade() {
  const s = trading,
    p = $('panel');
  p.style.display = 'block';
  p.innerHTML = '';
  const el = (tag, txt, parent) => {
    const e = document.createElement(tag);
    if (txt != null) e.textContent = txt;
    (parent || p).appendChild(e);
    return e;
  };
  const btn = (txt, fn, parent) => {
    el('button', txt, parent).onclick = () => {
      if (performance.now() - openedAt < 400 || trading !== s) return;
      fn();
      refreshLook();
      if (trading === s) showTrade();
    };
  };
  const row = (it, info) => {
    const r = el('div');
    r.className = 'it';
    el('small', info, el('span', itemName(it), r));
    return r;
  };
  btn('Fechar', closePanel, el('h2', s.name + ' · crédito ' + s.credit));
  el('h3', 'Oferecer (vira crédito)');
  const mine = carried();
  if (!mine.length) el('small', 'Você não tem nada nas mãos nem nos bolsos');
  mine.forEach((it) =>
    btn(
      'Dar +' + sellValue(it),
      () => {
        if (it.inv && it.inv.length) return say('Esvazie antes de oferecer');
        removeFromMe(it);
        s.items.push(it);
        s.credit += sellValue(it);
        snd('pick', 0.6);
      },
      row(it, 'com você'),
    ),
  );
  el('h3', 'Pegar');
  if (!s.items.length) el('small', 'Não sobrou nada');
  s.items.forEach((it) =>
    btn(
      'Pegar -' + valueOf(it),
      () => {
        if (s.credit < valueOf(it)) return say('Falta crédito. Ofereça alguma coisa antes');
        if (!take(it)) return say('Não cabe em você agora');
        s.items.splice(s.items.indexOf(it), 1);
        s.credit -= valueOf(it);
        snd('pick', 0.6);
      },
      row(it, 'com ' + s.name),
    ),
  );
}
