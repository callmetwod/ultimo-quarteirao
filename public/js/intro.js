'use strict';
// Carregamento com minijogo e a cena de abertura, filmada dentro do próprio mapa.

/* ---------- carregamento: tiro na cabeça ---------- */
// O tamanho e a descida são animação CSS, que continua lisa mesmo com o mapa sendo montado.
const ZOMBIE_ART = (shirt) =>
  '<svg viewBox="0 0 60 100" aria-hidden="true">' +
  '<path d="M17 70h11v30H17zM32 70h11v30H32z" fill="#2b2f38"/>' +
  '<path d="M14 36h32v36H14z" fill="' +
  shirt +
  '"/>' +
  '<path d="M4 38h11v26H4zM45 38h11v26H45z" fill="#7c8a6c"/>' +
  '<path d="M16 6h28v30H16z" fill="#879271"/><path d="M15 3h30v9H15z" fill="#2a1b10"/>' +
  '<path d="M21 18h6v5h-6zM34 18h6v5h-6z" fill="#e8d84a"/><path d="M23 28h15v4H23z" fill="#4a1414"/>' +
  '<rect class="head" x="8" y="0" width="44" height="40" fill="transparent"/></svg>';
let score = 0,
  played = false,
  spawnTimer = 0;
const bestHead = () => {
  try {
    return +localStorage.getItem('uq_head') || 0;
  } catch (e) {
    return 0;
  }
};
function scoreText(msg) {
  $('score').textContent = (msg || 'Na cabeça: ' + score) + ' · recorde ' + bestHead();
}
function spawnHead() {
  const arena = $('arena');
  // vai ficando mais rápido a cada acerto
  spawnTimer = setTimeout(spawnHead, Math.max(550, 1200 - score * 35));
  if (arena.querySelectorAll('.walker:not(.dead)').length >= 4) return;
  const z = document.createElement('div');
  z.className = 'walker';
  z.innerHTML = ZOMBIE_ART(pick(['#4c4650', '#5c4c3c', '#39453f', '#6a3a34']));
  z.style.left = 8 + Math.random() * 74 + '%';
  z.style.animationDuration = Math.max(2.2, 4.5 - score * 0.1) + 's';
  // quem chegou depois está mais longe: fica atrás
  z.style.zIndex = 1000 - (spawned++ % 1000);
  z.onanimationend = (e) => {
    if (e.animationName != 'near' || z.classList.contains('dead')) return;
    z.remove();
    score = 0;
    scoreText('Te pegaram!');
    arena.classList.remove('bitten');
    void arena.offsetWidth;
    arena.classList.add('bitten');
    navigator.vibrate?.(120);
  };
  arena.appendChild(z);
}
let spawned = 0;
$('arena').onpointerdown = (e) => {
  e.preventDefault();
  played = true;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume();
    gunshot(0.35, 1.2);
  } catch (err) {}
  const z = e.target.closest('.walker');
  // só a cabeça derruba
  if (!z || z.classList.contains('dead') || !e.target.classList.contains('head')) return;
  z.classList.add('dead');
  setTimeout(() => z.remove(), 400);
  score++;
  if (score > bestHead())
    try {
      localStorage.setItem('uq_head', score);
    } catch (err) {}
  scoreText();
};
function loadingDone() {
  const leave = () => {
    clearTimeout(spawnTimer);
    $('loading').remove();
    offerInstall(askName);
  };
  // quem está jogando decide quando sair; quem não tocou entra direto
  if (!played) return leave();
  document.querySelector('#loading .bar').hidden = true;
  document.querySelector('#loading p').textContent = 'Bairro pronto';
  $('enter').hidden = false;
  $('enter').onclick = leave;
}
scoreText();
spawnHead();
/* a abertura fala logo de cara: deixa as vozes dela já baixadas */
for (const n of several('abre', 4)) fetch('sounds/voz/' + n + '.mp3').catch(() => {});
/* uma dica enquanto o mapa é montado */
$('loadTip').textContent = pick([
  'Agachado, eles quase não te ouvem.',
  'Empurre um móvel pra frente da porta antes de dormir.',
  'Lençol na janela: quem não te vê não te procura.',
  'Calça jeans só rasga com faca.',
  'Tiro resolve um problema e chama vinte.',
  'Mordida não tem cura. Não deixe chegar perto.',
]);

/* ---------- abertura: quatro tomadas com a câmera dentro do mapa ---------- */
let cine = null,
  afterIntro = null;
const SHOTS = [
  {
    text: 'RÁDIO: "Belo Horizonte está um caos. Não saiam de casa. Repito: não saiam de casa!"',
    from: [-11.2, 1.7, -7.4],
    to: [-12.2, 1.35, -8],
    at: [-13.6, 0.9, -8.2],
  },
  {
    text: 'Cê obedeceu. Passou dias ouvindo gente se atacar na rua.',
    from: [-7, 3.2, 7.5],
    to: [-3, 2.4, 6],
    at: [-9, 1, 2],
    street: true,
  },
  { text: 'Hoje acabou a comida. A água, quase. Agora cê TEM que sair.', pantry: true },
  {
    text: 'Anda devagar e não faz barulho, que eles seguem o som.',
    from: [-10, 1.75, -10.9],
    to: [-10, 1.6, -10.4],
    at: [-10, 1.3, -9],
  },
];
function actor(o, x, z) {
  const m = person(o);
  m.g.position.set(x, 0, z);
  S.add(m.g);
  return { m, ph: Math.random() * 6, zombie: o.zombie };
}
/* uma pessoa correndo pela rua com três atrás */
function streetActors() {
  const dead = (x, z, shirt) =>
    actor({ zombie: true, skin: 0x879271, shirt, pants: 0x2b2f38, hair: 0x2a1b10 }, x, z);
  return [
    actor({ skin: 0xb98463, shirt: 0xb0392e, pants: 0x33404a, hair: 0x1d1410 }, -12, 2),
    dead(-14.5, 1.5, 0x4c4650),
    dead(-16, 2.8, 0x5c4c3c),
    dead(-17.5, 1.9, 0x39453f),
  ];
}
function shot(i) {
  const s = SHOTS[i];
  cine.i = i;
  cine.t = 0;
  cine.until = 7; // fica mais, se a fala ainda não tiver acabado
  cine.voiced = false;
  hush();
  cine.from = s.from;
  cine.to = s.to;
  cine.at = s.at;
  if (s.pantry) {
    const o =
        conts.find((c) => c.kind == 'geladeira' && houseAt(c.x, c.z) == 0) ||
        conts.find((c) => houseAt(c.x, c.z) == 0),
      fx = Math.sin(o.g.rotation.y),
      fz = Math.cos(o.g.rotation.y);
    cine.from = [o.x + fx * 2.3, 1.7, o.z + fz * 2.3];
    cine.to = [o.x + fx * 1.5, 1.5, o.z + fz * 1.5];
    cine.at = [o.x, 1.05, o.z];
  }
  const p = $('introText');
  p.textContent = s.text;
  p.style.animation = 'none';
  void p.offsetWidth; // reinicia o efeito de entrada
  p.style.animation = '';
  $('introNext').textContent = i == SHOTS.length - 1 ? 'Sair de casa' : 'Continuar';
  if (i == 0) hiss?.();
}
function cineTick(dt) {
  cine.t += dt;
  // toca assim que o áudio tiver carregado
  if (!cine.voiced && cine.t > 0.35) {
    const long = playVoice('abre' + (cine.i + 1), cine.i == 0);
    cine.voiced = long > 0;
    cine.until = Math.max(6, cine.t + long + 0.7);
  }
  const k = Math.min(1, cine.t / 6),
    mix = (a, b) => a + (b - a) * k;
  camPos.set(...cine.from.map((v, i) => mix(v, cine.to[i])));
  camAt.set(...cine.at);
  C.position.copy(camPos);
  pm.g.visible = cine.i == 3;
  cine.actors.forEach((a) => {
    const v = a.zombie ? 0.9 : 2.3;
    a.ph += dt * v * 3.2;
    a.m.g.position.x += dt * v;
    if (a.m.g.position.x > -1) a.m.g.position.x -= 16;
    a.m.g.rotation.y = Math.PI / 2;
    gait(a.m, a.ph, { v, k: 1, low: 0.015 });
    a.m.arms.forEach((arm, i) => {
      if (a.zombie) setArm(arm, -1.25 + Math.sin(a.ph * 0.5 + i) * 0.15, -0.4);
    });
  });
  // passa sozinho pra quem só quer assistir
  if (cine.t > cine.until && cine.i < SHOTS.length - 1) shot(cine.i + 1);
}
function showIntro(then) {
  afterIntro = then;
  cine = { actors: streetActors() };
  $('screen').style.display = 'none';
  document.body.classList.add('menu');
  $('intro').hidden = false;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume();
    loadSounds();
  } catch (e) {}
  shot(0);
}
function endIntro() {
  hush();
  cine.actors.forEach((a) => dispose(a.m));
  cine = null;
  pm.g.visible = true;
  $('intro').hidden = true;
  afterIntro();
}
$('introNext').onclick = () => (cine.i >= SHOTS.length - 1 ? endIntro() : shot(cine.i + 1));
$('introSkip').onclick = endIntro;
