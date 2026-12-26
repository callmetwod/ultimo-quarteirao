'use strict';
// Carregamento com minijogo e a cena de abertura, filmada dentro do próprio mapa.

/* ---------- carregamento: arrancar ferramentas do toco ---------- */
const TOOL_ART = [
  // facão, machado, pé de cabra, enxada: o cabo fica pra cima, a ponta enterrada no toco
  '<path d="M94 46h12v34H94z" fill="#6b4a2e"/><path d="M90 78h20l-4 36-12 8z" fill="#b9c0c6"/>',
  '<path d="M95 30h10v86H95z" fill="#8a5a34"/><path d="M62 78q10-14 33-6v30q-23 8-33-6z" fill="#b9c0c6"/><path d="M105 80h16v18h-16z" fill="#b0392e"/>',
  '<path d="M96 40q0-20 20-20t20 20h-8q0-12-12-12t-12 12v78H96z" fill="#3d4650"/>',
  '<path d="M95 24h10v92H95z" fill="#9b7245"/><path d="M62 96h43v12H74l-4 14h-8z" fill="#7a8088"/>',
];
let pulls = 0,
  taps = 0,
  need = 6,
  flying = false;
function showTool() {
  const g = $('tool');
  g.innerHTML = TOOL_ART[pulls % TOOL_ART.length];
  g.style.transform = '';
  g.classList.remove('out');
  flying = false;
}
$('stump').onpointerdown = (e) => {
  e.preventDefault();
  if (flying) return;
  const g = $('tool');
  taps++;
  if (taps >= need) {
    flying = true;
    taps = 0;
    pulls++;
    need = 5 + Math.floor(Math.random() * 6);
    g.classList.add('out');
    $('pullHint').textContent = 'Arrancadas: ' + pulls;
    setTimeout(showTool, 450);
  } else {
    // sobe um pouco a cada toque, tremendo
    g.style.transform =
      'translateY(' + (-30 * taps) / need + 'px) rotate(' + (taps % 2 ? 4 : -4) + 'deg)';
  }
  navigator.vibrate?.(flying ? 40 : 10);
};
function loadingDone() {
  const leave = () => {
    $('loading').remove();
    askName();
  };
  // quem está jogando decide quando sair; quem não tocou entra direto
  if (!pulls && !taps) return leave();
  document.querySelector('#loading .bar').hidden = true;
  document.querySelector('#loading p').textContent = 'Bairro pronto';
  $('enter').hidden = false;
  $('enter').onclick = leave;
}
showTool();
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
    text: 'RÁDIO: "…Belo Horizonte está um caos. Não saiam de casa, repito, não saiam…"',
    from: [-11.2, 1.7, -7.4],
    to: [-12.2, 1.35, -8],
    at: [-13.6, 0.9, -8.2],
  },
  {
    text: 'Você obedeceu. Passou dias ouvindo gente se atacando na rua.',
    from: [-7, 3.2, 7.5],
    to: [-3, 2.4, 6],
    at: [-9, 1, 2],
    street: true,
  },
  { text: 'Hoje acabou a comida. A água, quase. Agora você TEM QUE sair.', pantry: true },
  {
    text: 'Ande devagar e não faça barulho: eles seguem o som.',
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
  if (cine.t > 7 && cine.i < SHOTS.length - 1) shot(cine.i + 1);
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
  } catch (e) {}
  shot(0);
}
function endIntro() {
  cine.actors.forEach((a) => dispose(a.m));
  cine = null;
  pm.g.visible = true;
  $('intro').hidden = true;
  afterIntro();
}
$('introNext').onclick = () => (cine.i >= SHOTS.length - 1 ? endIntro() : shot(cine.i + 1));
$('introSkip').onclick = endIntro;
