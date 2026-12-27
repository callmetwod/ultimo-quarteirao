'use strict';
// Acontecimentos: coisas sorteadas que mudam o dia. Cada partida tem as suas, e na sua hora.
// O que precisa sobreviver ao save fica em P.ev; o que está acontecendo agora, nas variáveis daqui.

const nowDays = () => day + time; // 3.5 = meio-dia do dia 3
/* from = primeiro dia; w = peso no sorteio; sun = só de dia */
const EVENTS = {
  alarme: { from: 1, w: 2, start: startAlarm },
  caixa: { from: 2, w: 2, sun: true, start: startCrate },
  heli: { from: 3, w: 3, sun: true, start: startHeli },
};
/* sorteio da partida: quando cai a luz, quando seca a água e quando vem o primeiro acontecimento */
function newEvents(from = 1) {
  return {
    seed: (Math.random() * 1000) | 0, // decide quais torneiras ainda correm
    luz: from + rnd(2.3, 5),
    agua: from + rnd(2.8, 6),
    dark: false, // já caiu
    dry: false, // já secou
    next: nowDays() + rnd(0.3, 0.5),
    last: '',
    boxes: [], // caixas do exército já no chão
    barrels: [3, 3, 3], // garrafas que ainda dá pra encher em cada barril
  };
}
const powerOn = () => !P.ev.dark;
const waterOn = () => !P.ev.dry;

let heli = null,
  alarm = null,
  crate = null, // caindo
  smoke = null,
  engine = null,
  dripT = 0;

function eventsReset() {
  P.ev = newEvents();
  heli = alarm = crate = smoke = null; // a cena já foi esvaziada
  dripT = 0;
  engineOff();
}
/* recado mais demorado que o normal */
function tell(text) {
  say(text);
  msgT = 6;
}
/* perto do rádio quem avisa é ele; longe, é o personagem que percebe */
function announce(radio, text) {
  if (radio && nearRadio()) {
    hiss();
    speech('RÁDIO', radio);
  }
  tell(text);
}

/* ---------- luz e água ---------- */
function utilitiesTick(dt) {
  const ev = P.ev;
  if (!ev.dark && nowDays() >= ev.luz) {
    ev.dark = true;
    snd('bang', 0.35, 0.5);
    announce(
      'A usina parou. Não tem mais luz no bairro.',
      'Acabou a luz do bairro. As geladeiras pararam',
    );
  }
  if (!ev.dry && nowDays() >= ev.agua) {
    ev.dry = true;
    announce(null, 'A água da rua acabou. Agora só a da chuva');
  }
  // a chuva enche os barris devagar
  if (raining && (dripT += dt) > 20) {
    dripT = 0;
    ev.barrels = ev.barrels.map((n) => Math.min(6, n + 1));
  }
}

/* ---------- sorteio ---------- */
function rollEvent() {
  const ev = P.ev,
    light = time > 0.27 && time < 0.62,
    pool = Object.entries(EVENTS).filter(
      ([id, e]) => day >= e.from && id != ev.last && (light || !e.sun),
    );
  let r = Math.random() * pool.reduce((sum, [, e]) => sum + e.w, 0);
  const got = pool.find(([, e]) => (r -= e.w) < 0);
  // horda na rua ou nada cabendo agora: tenta de novo daqui a pouco
  if (!got || hordeOn() || !got[1].start()) {
    ev.next = nowDays() + 0.06;
    // sem par pra alternar, o mesmo pode vir de novo mais tarde
    if (!got) ev.last = '';
    return;
  }
  ev.last = got[0];
  ev.next = nowDays() + rnd(0.45, 0.95);
}
function eventsTick(dt) {
  utilitiesTick(dt);
  if (nowDays() >= P.ev.next && !heli && !alarm && !crate) rollEvent();
  if (alarm) alarmTick(dt);
  if (heli) heliTick(dt);
  if (crate) crateTick(dt);
  if (smoke) smokeTick(dt);
}

/* ---------- alarme de carro ---------- */
function startAlarm() {
  const near_ = cars.filter((c) => {
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    return d > 9 && d < 42;
  });
  if (!near_.length) return false;
  const c = pick(near_),
    g = new THREE.Group();
  g.position.set(c.x, 0, c.z);
  g.userData.global = true;
  for (const sx of [-0.6, 0.6])
    for (const sz of [-1.6, 1.6]) {
      const m = box(0.24, 0.14, 0.06, 0xffa21f, sx, 0.72, sz, g);
      m.material = new THREE.MeshBasicMaterial({ color: 0xffa21f });
      m.castShadow = false;
    }
  S.add(g);
  alarm = { x: c.x, z: c.z, g, t: rnd(26, 38), beep: 0, call: 0, hi: false };
  tell('Disparou um alarme de carro ' + whichSide(alarm));
  if (Math.hypot(c.x - P.x, c.z - P.z) < 28) wake('Acordou com um alarme de carro');
  return true;
}
function alarmTick(dt) {
  const a = alarm;
  if ((a.t -= dt) <= 0) {
    S.remove(a.g);
    freeGeo(a.g);
    alarm = null;
    return;
  }
  if ((a.call -= dt) <= 0) {
    a.call = 2;
    noise(38, a.x, a.z);
  }
  if ((a.beep -= dt) <= 0) {
    a.beep = 0.42;
    a.hi = !a.hi;
    a.g.visible = a.hi;
    tone(a.hi ? 940 : 700, 0.36, 0.1 * near(a, 55));
  }
}
function tone(freq, len, volume) {
  if (!AC || sleeping || volume <= 0.002) return;
  const o = AC.createOscillator(),
    low = AC.createBiquadFilter(),
    g = AC.createGain(),
    t = AC.currentTime;
  o.type = 'square';
  o.frequency.value = freq;
  low.type = 'lowpass';
  low.frequency.value = 1900;
  g.gain.setValueAtTime(volume * opts.volume, t);
  g.gain.setTargetAtTime(0, t + len * 0.8, 0.03);
  o.connect(low).connect(g).connect(AC.destination);
  o.start(t);
  o.stop(t + len + 0.1);
}

/* ---------- motor (helicóptero e avião) ---------- */
/* chiado grave cortado por um pulso: devagar parece hélice, rápido parece avião */
function engineOn(beat) {
  engineOff();
  if (!AC) return;
  const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate),
    data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(),
    low = AC.createBiquadFilter(),
    chop = AC.createGain(),
    pulse = AC.createOscillator(),
    depth = AC.createGain(),
    out = AC.createGain();
  src.buffer = buf;
  src.loop = true;
  low.type = 'lowpass';
  low.frequency.value = 420;
  chop.gain.value = 0.5;
  pulse.type = 'sawtooth';
  pulse.frequency.value = beat;
  depth.gain.value = 0.5;
  out.gain.value = 0;
  pulse.connect(depth).connect(chop.gain);
  src.connect(low).connect(chop).connect(out).connect(AC.destination);
  src.start();
  pulse.start();
  engine = { src, pulse, out };
}
function engineOff() {
  if (!engine) return;
  engine.src.stop();
  engine.pulse.stop();
  engine.out.disconnect();
  engine = null;
}
/* roda todo quadro, até pausado, pra calar o motor no pause */
function engineTick() {
  if (!engine) return;
  const from = heli || crate,
    on = from && running && !paused && !sleeping;
  engine.out.gain.setTargetAtTime(
    on ? 1.1 * near(from, 75) * (indoor(P.x, P.z) ? 0.55 : 1) * opts.volume : 0,
    AC.currentTime,
    0.15,
  );
}

/* o que voa aparece de longe, na frente da neblina */
function aboveFog(g) {
  g.traverse((m) => {
    if (!m.isMesh) return;
    m.material = m.material.clone();
    m.material.fog = false;
  });
}

/* ---------- helicóptero ---------- */
const HELI_TIME = 130,
  HELI_HIDE = 22; // segundos escondido até ele desistir
function heliModel() {
  const g = new THREE.Group(),
    olive = 0x4a5238,
    dark = 0x23272a;
  g.userData.global = true;
  put(g, 1.7, 1.5, 3.2, olive, 0, 0, 0);
  put(g, 1.5, 0.9, 0.9, 0x2b3b45, 0, 0.1, 1.9);
  put(g, 1.2, 0.35, 1.8, shade(olive, 0.8), 0, 0.9, -0.2);
  put(g, 0.45, 0.5, 3.6, olive, 0, 0.35, -3.3);
  put(g, 0.14, 1.3, 0.7, olive, 0, 0.9, -4.9);
  put(g, 0.05, 1.3, 0.12, dark, 0.2, 0.8, -4.9);
  put(g, 0.14, 0.5, 0.14, dark, 0, 1.2, -0.1);
  for (const sx of [-0.8, 0.8]) {
    put(g, 0.1, 0.1, 3.4, dark, sx, -1.15, 0.2);
    for (const sz of [-0.8, 1.1]) put(g, 0.08, 0.5, 0.08, dark, sx, -0.9, sz);
    put(g, 0.02, 0.7, 1.1, dark, sx * 1.07, 0.05, 0);
  }
  bake(g);
  const rotor = new THREE.Group();
  box(9, 0.05, 0.28, dark, 0, 0, 0, rotor);
  box(0.28, 0.05, 9, dark, 0, 0, 0, rotor);
  rotor.position.set(0, 1.48, -0.1);
  g.add(rotor);
  aboveFog(g);
  // sombra no chão: dá pra saber que ele está em cima sem olhar pro céu
  const shade_ = cyl(3, 3, 0.01, dark, 0, 0.04, 0, S, 10);
  shade_.material = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3 });
  shade_.castShadow = false;
  shade_.userData.global = true;
  return { g, rotor, shade: shade_ };
}
function startHeli() {
  const a = rnd(0, Math.PI * 2);
  heli = {
    ...heliModel(),
    x: P.x + Math.sin(a) * 72,
    z: P.z + Math.cos(a) * 72,
    seen: { x: P.x, z: P.z },
    ang: a,
    t: HELI_TIME,
    hid: 0,
    call: 0,
  };
  S.add(heli.g);
  engineOn(11);
  announce(
    'Tem um helicóptero rodando o bairro. Entra em casa e fica quieto, que o barulho chama eles.',
    'Helicóptero! Entre em algum lugar',
  );
  wake('Acordou com um helicóptero');
  return true;
}
function heliTick(dt) {
  const h = heli,
    inside = indoor(P.x, P.z);
  h.t -= dt;
  if (inside) h.hid += dt;
  else {
    h.hid = 0;
    h.seen = { x: P.x, z: P.z };
  }
  if (!h.leaving && (h.t <= 0 || h.hid > HELI_HIDE)) {
    h.leaving = true;
    tell(h.t <= 0 ? 'O helicóptero foi embora' : 'O helicóptero perdeu você de vista');
  }
  // roda em volta de onde te viu pela última vez; indo embora, segue reto
  h.ang += dt * 0.42;
  const wide = 21 + Math.sin(clock * 0.35) * 10; // ora passa em cima, ora abre a volta
  const tx = h.leaving ? h.x + Math.sin(h.g.rotation.y) * 20 : h.seen.x + Math.sin(h.ang) * wide,
    tz = h.leaving ? h.z + Math.cos(h.g.rotation.y) * 20 : h.seen.z + Math.cos(h.ang) * wide,
    d = Math.hypot(tx - h.x, tz - h.z) || 1,
    go = Math.min(d, (d > 20 || h.leaving ? 14 : 11) * dt);
  h.x += ((tx - h.x) / d) * go;
  h.z += ((tz - h.z) / d) * go;
  turnTo(h.g, Math.atan2(tx - h.x, tz - h.z), dt, 2.5);
  h.g.position.set(h.x, 8.6 + Math.sin(clock * 1.3) * 0.4, h.z);
  h.g.rotation.x = 0.12;
  h.shade.position.set(h.x, 0.04, h.z);
  h.rotor.rotation.y += dt * 21;
  const away = Math.hypot(h.x - P.x, h.z - P.z);
  if (away < 30 && (h.call -= dt) <= 0) {
    h.call = 2.5;
    noise(34, h.x, h.z);
  }
  if (!h.leaving || away < 85) return;
  S.remove(h.g, h.shade);
  freeGeo(h.g);
  freeGeo(h.shade);
  heli = null;
  engineOff();
}

/* ---------- caixa do exército ---------- */
const CRATE_LOOT = {
  sure: ['kit', 'agua', 'feijao', 'municao'],
  maybe: ['cartucho', 'atadura', 'municao', 'pregos', 'galao', 'jaqueta', 'feijao', 'agua'],
  rare: ['pistola', 'espingarda', 'trilha', 'machado'],
};
const crateKey = (b) => 'militar@' + b.x.toFixed(1) + ',' + b.z.toFixed(1);
/* um lugar aberto, nem perto nem longe, onde dê pra chegar andando */
function crateSpot() {
  for (let i = 0; i < 60; i++) {
    const a = rnd(0, Math.PI * 2),
      d = rnd(24, 40),
      x = Math.round(P.x + Math.sin(a) * d),
      z = Math.round(P.z + Math.cos(a) * d);
    if (Math.abs(x) > N - 4 || Math.abs(z) > N - 4 || indoor(x, z)) continue;
    let open = true;
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) if (grid[cell(z + dz) * G + cell(x + dx)]) open = false;
    if (!open || fixtures.some((f) => Math.hypot(f.x - x, f.z - z) < 2)) continue;
    const way = path(P.x, P.z, x, z, true),
      end = way[way.length - 1];
    if (end && Math.hypot(end[0] - x, end[1] - z) < 2) return { x, z };
  }
  return null;
}
/* três no chão: outra pessoa já levou a mais antiga */
function takeOldCrate() {
  if (P.ev.boxes.length < 3) return;
  const o = conts.find((o) => o.key == crateKey(P.ev.boxes.shift()));
  if (!o) return;
  S.remove(o.g);
  freeGeo(o.g);
  solids.splice(solids.indexOf(o), 1);
  conts.splice(conts.indexOf(o), 1);
  makeGrid();
}
function startCrate() {
  const at = crateSpot();
  if (!at) return false;
  takeOldCrate();
  const g = new THREE.Group();
  g.userData.global = true;
  put(g, 1, 0.8, 0.7, KIND.militar.c, 0, 0.4, 0);
  for (const [dx, dz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const rope = put(g, 0.03, 2.4, 0.03, 0xcfc8b0, dx * 0.75, 1.9, dz * 0.75);
    rope.rotation.set(dz * 0.4, 0, -dx * 0.4);
  }
  put(g, 3.2, 0.25, 3.2, 0xb9b08a, 0, 3.05, 0);
  put(g, 2.3, 0.35, 2.3, 0xcfc6a0, 0, 3.3, 0);
  bake(g);
  aboveFog(g);
  g.position.set(at.x, 26, at.z);
  S.add(g);
  crate = { ...at, g, y: 26 };
  engineOn(30);
  announce(
    'Atenção: o exército largou uma caixa de suprimentos. Quem for buscar, não vai achando que está sozinho.',
    'Caixa do exército ' + bearing(at) + '. Siga a marca vermelha',
  );
  return true;
}
function crateTick(dt) {
  const c = crate;
  c.y = Math.max(0, c.y - dt * 2.2);
  c.g.position.y = c.y;
  c.g.rotation.y += dt * 0.25;
  if (c.y > 0) return;
  // caiu em cima de alguém: espera sair de baixo pra não prender ninguém dentro da caixa
  if (Math.hypot(P.x - c.x, P.z - c.z) < 1.3) return;
  S.remove(c.g);
  freeGeo(c.g);
  crate = null;
  engineOff();
  const o = addCrate(c);
  for (const id of CRATE_LOOT.sure) add2(o, mk(id));
  add2(o, mk(pick(CRATE_LOOT.maybe)));
  if (Math.random() < 0.35) add2(o, mk(pick(CRATE_LOOT.rare)));
  P.ev.boxes.push({ x: c.x, z: c.z });
  makeGrid();
  smokeAt(c);
  snd('bang', near(c, 60), 0.6);
  noise(40, c.x, c.z);
  // mais alguém viu cair
  if (day >= 3 && Math.random() < 0.5) crateRival(c);
}
const addCrate = (b) => furniture('militar', b.x, b.z, 0);
function crateRival(c) {
  for (let i = 0; i < 20; i++) {
    const x = Math.round(c.x + rnd(-7, 7)),
      z = Math.round(c.z + rnd(-7, 7));
    if (indoor(x, z) || grid[cell(z) * G + cell(x)] || Math.hypot(x - P.x, z - P.z) < 14) continue;
    addSurvivor({
      x,
      z,
      bad: true,
      mood: 'hostile',
      weapon: Math.random() < 0.35 ? 'pistola' : pick(['faca', 'taco', 'pedecabra']),
      items: [mk('atadura')],
    });
    return;
  }
}
/* as que ainda valem a viagem, pro mapa */
const crateMarks = () => [
  ...(crate ? [crate] : []),
  ...P.ev.boxes.filter((b) => conts.find((o) => o.key == crateKey(b))?.items.length),
];
/* partida carregada: a caixa volta pro lugar, e o save põe os itens que restavam */
function restoreCrates(saved) {
  P.ev.boxes = P.ev.boxes.filter((b) => saved.some((c) => c.key == crateKey(b)));
  P.ev.boxes.forEach(addCrate);
}

/* fumaça vermelha pra achar de longe */
function smokeAt(c) {
  const g = new THREE.Group();
  g.userData.global = true;
  g.position.set(c.x, 0.8, c.z);
  const m = new THREE.MeshStandardMaterial({
    color: 0xc4483a,
    transparent: true,
    opacity: 0.42,
    flatShading: true,
    depthWrite: false,
  });
  for (let i = 0; i < 18; i++) {
    const p = box(0.7, 0.7, 0.7, 0xc23a2a, 0, 0, 0, g);
    p.material = m;
    p.castShadow = p.receiveShadow = false;
  }
  S.add(g);
  smoke = { g, t: 100 };
}
function smokeTick(dt) {
  if ((smoke.t -= dt) <= 0) {
    S.remove(smoke.g);
    freeGeo(smoke.g);
    smoke = null;
    return;
  }
  smoke.g.children.forEach((p, i) => {
    const k = (clock * 0.12 + i / 18) % 1;
    p.position.set(Math.sin(k * 5 + i) * k * 1.2, k * 11, Math.cos(k * 4 + i) * k * 1.2);
    p.rotation.set(k * 3 + i, k * 4, i);
    p.scale.setScalar(0.4 + k * 1.7);
  });
}
/* "ao norte", com o mapa de norte pra cima */
function bearing(o) {
  const a = Math.atan2(o.x - P.x, P.z - o.z);
  return ['ao norte', 'a leste', 'ao sul', 'a oeste'][(Math.round(a / (Math.PI / 2)) + 4) % 4];
}
