'use strict';
// Central de testes: começa direto em cada situação. Só existe no link de teste (dev), com ?teste no endereço
// (?teste=horda vai direto numa delas). Nada daqui mexe na partida salva, nos recordes ou no contador.

if (TESTING) {
  const put_ = (x, z, yaw = 0) => Object.assign(P, { x, z, yaw }, (camYaw = yaw));
  const street = () => put_(0, 2);
  const daylight_ = () => (time = 0.4);
  /* do lado de alguém, virado pra ele */
  const nextTo = (name) => () => {
    const s = survivors.find((s) => s.name == name);
    for (const other of survivors) other.met = other != s; // só ele cumprimenta
    for (const [dx, dz] of [
      [0, 2],
      [0, -2],
      [2, 0],
      [-2, 0],
    ])
      // prettier-ignore
      if (!blocked(s.x + dx, s.z + dz) && houseAt(s.x + dx, s.z + dz) == houseAt(s.x, s.z))
        return put_(s.x + dx, s.z + dz, Math.atan2(-dx, -dz));
  };
  const onDay = (n) => () => {
    day = n;
    P.ev.luz = Math.min(P.ev.luz, n);
    P.ev.agua = Math.min(P.ev.agua, n);
    street();
  };
  const SCENES = {
    abertura: ['Abertura e tutorial dublados'],
    radio: ['Rádio: todas as falas', () => (radioN = 0)],
    cida: ['Dona Cida', nextTo('Dona Cida')],
    bento: ['Seu Bento', nextTo('Seu Bento')],
    vizinho: ['Vizinho e vizinha', () => meet(false)],
    saqueador: ['Saqueador', () => meet(true)],
    helicoptero: ['Helicóptero', () => (street(), daylight_(), startHeli())],
    caixa: ['Caixa do exército', () => (street(), daylight_(), startCrate())],
    alarme: ['Alarme de carro', () => (street(), startAlarm())],
    luz: ['Luz acabando (à noite, em 8 s)', () => ((time = 0.86), (P.ev.luz = soon(8)))],
    agua: ['Água acabando (em 25 s)', byTap],
    horda: ['Horda (em 5 s)', () => ((day = 2), (time = 0.8 - 5 / 420))],
    noite: ['Noite', () => (time = 0.82)],
    chuva: ['Chuva', () => (street(), setRain(true), (weatherT = 90))],
    dia5: ['Dia 5', onDay(5)],
    dia10: ['Dia 10', onDay(10)],
    volta: ['Seu personagem que virou zumbi', oldSelf],
    morte: ['Tela de morte', () => die()],
    instalar: ['Aviso de instalar'],
  };
  const soon = (s) => nowDays() + s / 420;
  function meet(bad) {
    street();
    const mood = bad ? 'hostile' : 'friendly';
    addSurvivor({
      name: 'Wesley',
      x: 1.6,
      z: 4.4,
      bad,
      mood,
      weapon: 'faca',
      items: [mk('barra')],
    });
    addSurvivor({ name: 'Bia', x: -1.6, z: 4.4, bad, mood, weapon: 'taco', items: [mk('agua')] });
  }
  function byTap() {
    const o = fixtures.find((f) => f.fix == 'tap' && tapRuns(f));
    for (const [dx, dz] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ])
      // prettier-ignore
      if (!blocked(o.x + dx, o.z + dz) && houseAt(o.x + dx, o.z + dz) == houseAt(o.x, o.z))
        put_(o.x + dx, o.z + dz, Math.atan2(-dx, -dz));
    P.hands = [mk('garrafa'), mk('garrafa')];
    refreshLook();
    P.ev.agua = soon(25);
  }
  function oldSelf() {
    street();
    spawnZ(false);
    const q = zombies[zombies.length - 1],
      items = ['trilha', 'machado', 'kit'].map(mk);
    const wear = { torso: 'moletom', legs: 'jeans', back: 'trilha' };
    Object.assign(q, { x: 1, z: 12, hp: 160, ghost: { name: 'Você', day: 4, items, wear } });
    dressGhost(q);
  }
  function kit() {
    P.wear.back = P.wear.back || mk('trilha');
    P.hands = [mk('machado'), null];
    for (const id of [
      'pistola',
      'municao',
      'municao',
      'kit',
      'atadura',
      'agua',
      'feijao',
      'martelo',
      'pregos',
      'isqueiro',
    ])
      take(mk(id));
    refreshLook();
    say('Mochila cheia');
  }

  let god = true; // começa sem morrer
  setInterval(() => {
    if (!god || !running || paused) return;
    Object.assign(P, { hp: 100, inf: 0, bleed: false, sprain: 0 });
    for (const k of ['food', 'water', 'sleep']) P[k] = Math.max(P[k], 60);
    R.domElement.style.filter = '';
  }, 100);

  /* as vozes baixam no primeiro toque: espera, senão a primeira fala sai muda */
  const voicesIn = async () => {
    for (let i = 0; i < 40 && !VOICE_FILES.every((n) => buffers['voz/' + n]); i++)
      await new Promise((done) => setTimeout(done, 200));
  };
  async function open(id) {
    list.hidden = true;
    if (id == 'instalar') return showInstall();
    if (id == 'abertura') {
      if (running) return location.assign('?teste=abertura');
      return showIntro(() => (start(), startTutorial(true, true)));
    }
    if (!running) start();
    await voicesIn();
    if (heli || alarm || crate) {
      say('Espere o acontecimento atual acabar');
      return;
    }
    const ok = SCENES[id][1]();
    P.ev.next = soon(90); // nenhum sorteio no meio do teste
    if (ok === false) say('Não deu aqui. Tente de novo');
  }
  const button = (name, run) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => run(b);
    return b;
  };
  const scenes = () => Object.entries(SCENES).map(([id, [name]]) => button(name, () => open(id)));

  // dentro do jogo: um botão que abre a lista
  const bar = document.createElement('div'),
    list = document.createElement('div');
  bar.id = 'testBar';
  list.id = 'testList';
  list.hidden = true;
  list.append(
    button('Imortal: ligado', (b) => {
      god = !god;
      b.textContent = 'Imortal: ' + (god ? 'ligado' : 'desligado');
    }),
    button('Encher a mochila', kit),
    button('Avançar 2 horas', () => (time += 2 / 24)),
    ...scenes(),
  );
  for (const ev of ['pointerdown', 'touchstart'])
    bar.addEventListener(ev, (e) => e.stopPropagation());
  bar.append(
    button('Teste', () => (list.hidden = !list.hidden)),
    list,
  );
  document.body.append(bar);

  // no menu: o teste do link ou a lista inteira
  const asked = new URLSearchParams(location.search).get('teste'),
    home = document.createElement('div');
  // o menu de sempre fica lá, escondido: o resto do jogo conta com os botões dele
  for (const e of $('vHome').children) e.hidden = true;
  $('vHome').append(home);
  home.id = 'testHome';
  $('tagline').textContent = 'Modo de teste: você não morre e nada fica salvo.';
  $('beta').hidden = true;
  const all = () => home.replaceChildren(...scenes());
  if (SCENES[asked])
    home.replaceChildren(
      button('Testar: ' + SCENES[asked][0], () => open(asked)),
      button('Ver todos os testes', all),
    );
  else all();
}
