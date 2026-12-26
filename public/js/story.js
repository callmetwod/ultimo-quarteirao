'use strict';
// Primeira história: "O do interior". Três dias em Ravena, três jeitos de terminar.

const TALE_SAVE = 'uq_story',
  TALE_DONE = 'uq_story_done';
let tale = null; // { act, got, night, wave }
let marker = [];

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (e) {
    return null;
  }
};
const write = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch (e) {}
};

/* caixa de conversa: o jogo espera você responder */
function ask(who, text, choices) {
  paused = true;
  $('msg').textContent = '';
  joyId = look = null;
  joy = { x: 0, y: 0 };
  $('knob').style.transform = '';
  $('talkWho').textContent = who;
  $('talkText').textContent = text;
  $('talkBtns').replaceChildren(
    ...choices.map(([label, then]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = () => {
        $('talk').hidden = true;
        paused = false;
        if (then) then();
      };
      return b;
    }),
  );
  $('talk').hidden = false;
}
function give(id) {
  const it = mk(id);
  if (!take(it)) dropItem(it, P.x, P.z);
  refreshLook();
}
const carrying = (id) => carried().find((i) => i.id == id);
const sitioPlanks = () =>
  doors.reduce((n, o) => n + (houseAt(o.x, o.z) == 0 ? o.planks || 0 : 0), 0);
const npc = (name) => survivors.find((s) => s.name == name);
function addNpc(name, x, z, look, shirt) {
  addSurvivor({ name, x, z, look, shirt, weapon: null, story: true });
}
function removeNpc(name) {
  const s = npc(name);
  if (!s) return;
  dispose(s.m);
  survivors.splice(survivors.indexOf(s), 1);
}

/* ---------- pontos de conversa e de ação ---------- */
const SPOTS = [
  {
    x: 16.4,
    z: 10.4,
    when: () => tale.act == 1 && !tale.got.bento,
    label: 'Falar com Seu Bento',
    act: () =>
      ask(
        'Seu Bento',
        'Tô fechando. Meu filho não atende desde cedo, vou atrás dele em Sabará. Leva o que der numa viagem só, depois a gente acerta.',
        [
          ['Água e comida', () => bento('comida')],
          ['Martelo e pregos', () => bento('ferramenta')],
        ],
      ),
  },
  {
    x: -3.2,
    z: 11.8,
    when: () => tale.act == 1 && !tale.got.cida,
    label: 'Falar com Dona Cida',
    act: () => {
      tale.got.cida = true;
      ask(
        'Dona Cida',
        'Cê viu aquilo? Minha filha mora no Barreiro... O carro tá aí, mas sem um pingo de gasolina. E meu remédio de pressão ficou na casa paroquial. Hoje eu não dou conta de buscar.',
        [['Amanhã eu vejo isso']],
      );
    },
  },
  {
    x: -21.4,
    z: 30.4,
    mark: true,
    when: () => tale.act == 1 && tale.got.radio && tale.got.bento && tale.got.cida,
    label: 'Dormir',
    act: () =>
      ask('Você', 'Tranca a porta, deixa o rádio ligado e tenta dormir.', [
        ['Dormir', () => act2()],
        ['Ainda não'],
      ]),
  },
  {
    x: 22.2,
    z: -2.4,
    mark: true,
    when: () => tale.act == 2 && !tale.got.remedio,
    label: 'Pegar o remédio',
    act: () => {
      tale.got.remedio = true;
      snd('pick', 0.6);
      say('Pegou o remédio da Dona Cida');
    },
  },
  {
    x: -3.2,
    z: 11.8,
    when: () => tale.act == 2,
    label: 'Falar com Dona Cida',
    act: () => cidaDay2(),
  },
  {
    x: -13.6,
    z: 21.2,
    mark: () => sitioPlanks() > 0,
    when: () => tale.act == 2,
    label: 'Esperar a noite',
    act: () =>
      ask(
        'Você',
        'O sol tá baixando. Depois que escurecer não vai dar pra sair buscar mais nada.',
        [['Esperar a noite', () => act3()], ['Ainda falta coisa']],
      ),
  },
  {
    x: 7.5,
    z: 8.3,
    mark: true,
    when: () => tale.act == 3 && tale.night == 'fuga',
    label: 'Dar partida',
    act: () => ending('partir'),
  },
];
const spotsNow = () => (tale && MAP == 'ravena' ? SPOTS.filter((s) => s.when()) : []);

function bento(choice) {
  tale.got.bento = choice;
  if (choice == 'comida') ['agua', 'agua', 'feijao', 'barra'].forEach(give);
  else ['martelo', 'pregos'].forEach(give);
  ask(
    'Seu Bento',
    choice == 'comida'
      ? 'Ferramenta o sacristão guardava atrás da igreja, se precisar. Se cuida, viu.'
      : 'Prego é o que eu mais tenho. Tábua tem uma pilha no fundo do meu quintal, pela estradinha. Se cuida, viu.',
    [['Vai com Deus']],
  );
}
function cidaDay2() {
  const can = carrying('galao');
  if (can && !tale.got.gasolina) {
    removeFromMe(can);
    refreshLook();
    tale.got.gasolina = true;
    return ask(
      'Dona Cida',
      'Gasolina! Põe no tanque. Se a coisa apertar de noite, a gente sai pela estrada de terra.',
      [['Combinado']],
    );
  }
  if (tale.got.remedio && !tale.got.entregou) {
    tale.got.entregou = true;
    return ask('Dona Cida', 'Deus te abençoe. Já tava vendo tudo rodando.', [
      ['Fica em casa, tranca tudo'],
    ]);
  }
  ask(
    'Dona Cida',
    tale.got.gasolina
      ? 'O fusca tá abastecido. Eu fico pronta.'
      : 'Sem gasolina esse carro é enfeite. O padre guardava um galão lá no adro.',
    [['Tá bom']],
  );
}

/* ---------- os três dias ---------- */
function taleStart() {
  MAP = 'ravena';
  reset();
  tale = { act: 1, got: {} };
  addNpc('Seu Bento', 16.4, 10.4, 9, 0x5d6b7a);
  addNpc('Dona Cida', -3.2, 11.8, 4, 0x7a4a86);
  car(7.5, 9, 0x3d6a8a, 'fusca');
  dropItem(mk('taco'), -18.4, 21.8);
  for (let i = 0; i < 8; i++) dropItem(mk('tabua'), 10.5, 21);
  makeGrid();
  start();
  checkpoint();
  ask(
    'Ravena, distrito de Sabará · Dia 1',
    'Do seu quintal dá pra ver Belo Horizonte queimando. O telefone não completa ligação. O rádio da venda ainda está falando.',
    [['Levantar']],
  );
}
function act2() {
  tale.act = 2;
  removeNpc('Seu Bento');
  P.sleep = 100;
  P.hp = Math.min(100, P.hp + 30);
  if (tale.got.bento == 'comida') {
    dropItem(mk('martelo'), 6, -18);
    dropItem(mk('pregos'), 6.4, -18);
  }
  dropItem(mk('galao'), -6.6, -6);
  // os primeiros que vieram andando da capital
  for (const [x, z] of [
    [-40, 7],
    [-37, 6],
    [-44, 9],
    [24, 7],
    [36, 6],
    [1, -22],
  ])
    walker(x, z);
  makeGrid();
  checkpoint();
  ask(
    'Dia 2',
    'O rádio só chia de vez em quando. O Seu Bento foi embora de madrugada. Tem gente andando errado lá no fim da rua. Arrume o que der antes de escurecer.',
    [['Começar']],
  );
}
function act3() {
  tale.act = 3;
  tale.night = 'escolha';
  checkpoint();
  const ready = tale.got.gasolina;
  ask(
    'Dona Cida',
    ready
      ? 'Ouviu? É muita gente descendo a rua. O carro tá pronto. A gente vai agora ou se tranca aí na sua casa?'
      : 'Ouviu? É muita gente descendo a rua. O carro tá seco, menino. Deixa eu ficar aí com você.',
    ready
      ? [
          ['Vamos embora', () => flee()],
          ['A gente fica', () => hold()],
        ]
      : [['Entra, tranca tudo', () => hold()]],
  );
}
function flee() {
  tale.night = 'fuga';
  const c = npc('Dona Cida');
  Object.assign(c, { x: 6, z: 9.5 });
  c.m.g.position.set(c.x, 0, c.z);
  Object.assign(P, { x: -16, z: 21 });
  for (let i = 0; i < 9; i++) walker(-30 - i * 1.7, 5.5 + (i % 4), true);
  say('Corra até o carro da Dona Cida');
}
function hold() {
  tale.night = 'cerco';
  tale.left = 150;
  tale.wave = 0;
  const c = npc('Dona Cida');
  Object.assign(c, { x: -19, z: 29 });
  c.m.g.position.set(c.x, 0, c.z);
  say('Aguente até amanhecer');
}
function walker(x, z, hunting) {
  spawnZ(false);
  const q = zombies[zombies.length - 1];
  Object.assign(q, { x, z, hunting });
  if (hunting) q.pace *= 1.4;
  q.m.g.position.set(x, 0, z);
}

const ENDINGS = {
  ficar: () => [
    'Amanheceu',
    tale.got.entregou
      ? 'Eles foram dispersando com o sol. Dona Cida fez café com o resto do gás e não falou da filha. A casa ficou de pé. Hoje.'
      : 'Eles foram dispersando com o sol. Dona Cida não acordou direito: a pressão. O remédio dela ficou na casa paroquial.',
  ],
  partir: () => [
    'A estrada de terra',
    'O fusca pegou na terceira tentativa. Pela BR não passa nada, então vocês foram pro lado de Caeté. Dona Cida olhou pra trás até Ravena sumir na poeira.' +
      (tale.got.entregou ? '' : ' Sem o remédio, ela passou a viagem calada, com a mão no peito.'),
  ],
  sozinho: () => [
    'Sozinho',
    'Você saiu pelo fim da rua sem fazer barulho. Não olhou pra trás. A luz da casa da Dona Cida ainda estava acesa.',
  ],
};
function ending(kind) {
  const [title, text] = ENDINGS[kind]();
  const done = read(TALE_DONE) || [];
  if (!done.includes(kind)) done.push(kind);
  write(TALE_DONE, done);
  try {
    localStorage.removeItem(TALE_SAVE);
  } catch (e) {}
  running = false;
  tale.night = 'fim';
  ask(
    'Fim · ' + title,
    text +
      '\n\nFinais encontrados: ' +
      done.length +
      ' de 3. Origem liberada no sandbox: você começa com um martelo e uma garrafa de água.',
    [['Voltar ao menu', () => location.reload()]],
  );
}
/* quem terminou a história começa o sandbox um pouco mais preparado */
function originPerk() {
  if (MAP != 'bairro' || !(read(TALE_DONE) || []).length) return;
  give('martelo');
  give('agua');
}

/* ---------- salvar por dia, morrer e voltar ---------- */
function checkpoint() {
  write(TALE_SAVE, { act: tale.act, got: tale.got, snap: snapshot() });
}
function taleLoad(save) {
  MAP = 'ravena';
  reset();
  car(7.5, 9, 0x3d6a8a, 'fusca');
  tale = { act: save.act, got: save.got };
  restore(save.snap);
  start();
  // o dia 3 começa na conversa
  if (tale.act == 3) act3();
}
function taleDeath() {
  const save = read(TALE_SAVE);
  ask('Você morreu', 'Em Ravena, ninguém ficou sabendo.', [
    ...(save
      ? [
          [
            'Voltar ao começo do dia ' + save.act,
            () => {
              R.domElement.style.filter = '';
              taleLoad(save);
            },
          ],
        ]
      : []),
    ['Menu', () => location.reload()],
  ]);
}
function taleMenu() {
  const save = read(TALE_SAVE);
  if (!save) return taleStart();
  ask('O do interior', 'Você parou no dia ' + save.act + '.', [
    ['Continuar', () => taleLoad(save)],
    ['Começar de novo', () => taleStart()],
    ['Voltar'],
  ]);
}

/* ---------- a cada quadro ---------- */
function goals() {
  const g = tale.got,
    item = (ok, text) => (ok ? '✓ ' : '• ') + text;
  if (tale.act == 1)
    return [
      'Dia 1 · Fumaça',
      item(g.radio, 'Ouvir o rádio na venda'),
      item(g.bento, 'Falar com Seu Bento'),
      item(g.cida, 'Falar com Dona Cida'),
      ...(g.radio && g.bento && g.cida ? ['• Dormir no sítio'] : []),
    ];
  if (tale.act == 2)
    return [
      'Dia 2 · Antes de escurecer',
      item(sitioPlanks() >= 4, 'Pregar tábuas no sítio (' + Math.min(4, sitioPlanks()) + '/4)'),
      item(g.entregou, g.remedio ? 'Levar o remédio pra Cida' : 'Remédio na casa paroquial'),
      item(g.gasolina, 'Gasolina pro fusca (adro)'),
      '• Esperar a noite na varanda',
    ];
  if (tale.night == 'fuga') return ['A noite', '• Chegar no fusca'];
  const s = Math.max(0, Math.ceil(tale.left || 0));
  return [
    'A noite',
    '• Aguentar: ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'),
    'ou fugir sozinho pelo leste',
  ];
}
function markers(list) {
  while (marker.length < list.length) {
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15),
      new THREE.MeshBasicMaterial({ color: 0xf4b62c, fog: false }),
    );
    marker.push(m);
  }
  marker.forEach((m, i) => {
    const s = list[i];
    if (!s) return void S.remove(m);
    if (!m.parent) S.add(m);
    // de perto o botão já diz o que fazer: o losango só atrapalha
    m.visible = Math.hypot(s.x - P.x, s.z - P.z) > 2.6;
    m.position.set(s.x, 2.1 + Math.sin(performance.now() / 260) * 0.1, s.z);
    m.rotation.y += 0.04;
  });
}
function taleTick(dt) {
  // sem história (prévia solta) fica o fim de tarde parado
  if (!tale) return void (time = 0.74);
  day = tale.act;
  const g = tale.got;
  if (tale.act == 1) time = 0.74;
  else if (tale.act == 2) time = 0.42;
  else time = tale.night == 'cerco' && tale.left < 25 ? 0.23 : 0.86;
  // a fome não pode matar a história
  P.food = Math.max(P.food, 30);
  P.water = Math.max(P.water, 30);
  P.sleep = Math.max(P.sleep, 60);
  const [rx, rz] = RADIOS.ravena[0];
  if (!g.radio && Math.hypot(P.x - rx, P.z - rz) < 4.5) g.radio = true;
  if (tale.night == 'cerco') {
    tale.left -= dt;
    if ((tale.wave -= dt) <= 0 && zombies.filter((q) => !q.dead).length < 12) {
      tale.wave = 24;
      for (let i = 0; i < 4; i++) walker(-42 + i * 1.6, 5 + (i % 3) * 1.6, true);
    }
    if (tale.left <= 0) return ending('ficar');
  }
  // quem veio pro cerco sabe que tem gente em casa
  for (const q of zombies)
    if (q.hunting && !q.dead && !q.goal && q.wait <= 0) {
      q.goal = { x: P.x, z: P.z };
      q.rage = 6;
      q.heard = true;
    } else if (q.hunting) q.rage = 6;
  if (tale.act == 3 && tale.night != 'escolha' && P.x > 45) return ending('sozinho');
  markers(spotsNow().filter((s) => (typeof s.mark == 'function' ? s.mark() : s.mark !== false)));
  const lines = goals().join('\n');
  if ($('goal').textContent != lines) $('goal').textContent = lines;
  $('goal').hidden = false;
}

// o modo história saiu do menu (beta 0.18); o código fica para reaproveitar no mundo aberto
