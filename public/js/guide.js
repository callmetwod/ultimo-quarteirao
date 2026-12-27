'use strict';
// Dicas na primeira vez

const TIPS_KEY = 'uq_tips';
let seenTips = {};
try {
  seenTips = JSON.parse(localStorage.getItem(TIPS_KEY)) || {};
} catch (e) {}
const TIPS = [
  ['cont', () => target()?.[1] == 'cont', 'Abra armários e geladeiras: toque no item pra pegar'],
  ['bag', () => P.hands[0] && !P.wear.back, 'Sem mochila cabe pouco. Procure uma num guarda-roupa'],
  ['hurt', () => P.bleed, 'Sangrando: use uma atadura antes que a vida acabe'],
  [
    'gun',
    () => gunInHands(),
    'O pontinho no centro é a mira: arraste a tela. Na cabeça o estrago é maior',
  ],
  ['night', () => time > 0.78, 'Anoiteceu. Feche portas, tape janelas e faça silêncio'],
  [
    'z',
    () => zombies.some((q) => !q.dead && Math.hypot(q.x - P.x, q.z - P.z) < 8),
    'Agachado, eles te veem bem menos. Se agarrarem, toque rápido',
  ],
];
let tipT = 4;
function tipsTick(dt) {
  if ((tipT -= dt) > 0 || msgT > 0 || grab || tut) return;
  tipT = 1;
  const tip = TIPS.find(([id, when]) => !seenTips[id] && when());
  if (!tip) return;
  seenTips[tip[0]] = 1;
  say(tip[2]);
  msgT = 5;
  tipT = 9;
  try {
    localStorage.setItem(TIPS_KEY, JSON.stringify(seenTips));
  } catch (e) {}
}

/* mini tutorial da primeira partida: um passo de cada vez, avança quando a pessoa faz */
const TUT_KEY = 'uq_tut';
const STEPS = [
  { text: 'Arraste o <b>joystick</b> pra andar', el: 'stick', done: (t) => t.walked > 3 },
  { text: 'Arraste o <b>resto da tela</b> pra olhar em volta', done: (t) => t.turned > 1.4 },
  {
    text: 'Chegue perto de uma porta, armário ou item e toque em <b>Usar</b>',
    el: 'bUse',
    done: (t) => t.used,
  },
  {
    text: 'Abra o <b>Inventário</b>: mãos, bolsos, mochila e roupa',
    el: 'bBag',
    done: () => bagOpen,
  },
  {
    text: 'Toque em <b>Agachar</b>: faz menos barulho e te veem menos',
    el: 'bSneak',
    done: () => P.sneak,
  },
  { text: '<b>Mordida não tem cura.</b> Se te agarrarem, toque rápido pra se soltar', ok: true },
];
let tut = null;
function forgetTutorial() {
  try {
    localStorage.removeItem(TUT_KEY);
  } catch (e) {}
}
function startTutorial(fresh, force) {
  endTutorial();
  let done = false;
  try {
    done = !!localStorage.getItem(TUT_KEY);
  } catch (e) {}
  if (!force && (done || !fresh || TESTING)) return;
  tut = { i: 0, walked: 0, turned: 0, used: false, x: P.x, z: P.z, yaw: camYaw };
  showStep();
}
function showStep() {
  const s = STEPS[tut.i];
  $('tut').hidden = false;
  $('tutTxt').innerHTML = s.text;
  $('tutSkip').textContent = s.ok ? 'Entendi' : 'Pular tutorial';
  document.querySelectorAll('.hint').forEach((e) => e.classList.remove('hint'));
  if (s.el) $(s.el).classList.add('hint');
  tut.voiced = narrate('tut' + (tut.i + 1));
}
function endTutorial() {
  tut = null;
  $('tut').hidden = true;
  document.querySelectorAll('.hint').forEach((e) => e.classList.remove('hint'));
}
function finishTutorial() {
  endTutorial();
  try {
    localStorage.setItem(TUT_KEY, '1');
  } catch (e) {}
}
/* depois do tutorial, ou direto pra quem já fez */
function firstTip() {
  hush();
  say('Ache o galpão: lá tem martelo e pregos.');
  narrate('galpao');
}
function tutorialTick() {
  if (!tut) return;
  tut.walked += Math.hypot(P.x - tut.x, P.z - tut.z);
  tut.turned += Math.abs(camYaw - tut.yaw);
  Object.assign(tut, { x: P.x, z: P.z, yaw: camYaw });
  const s = STEPS[tut.i];
  // o áudio pode terminar de carregar depois que o passo já está na tela
  tut.voiced = tut.voiced || narrate('tut' + (tut.i + 1));
  if (s.ok || !s.done(tut)) return;
  tut.i++;
  // o que foi feito antes da hora não conta pro próximo passo
  tut.used = false;
  snd('pick', 0.4, 1.4);
  showStep();
}
$('tutSkip').onclick = () => {
  finishTutorial();
  firstTip();
};
// na captura: antes do botão pegar o item e ele deixar de ser o alvo
$('bUse').addEventListener(
  'pointerdown',
  () => {
    if (tut && target()) tut.used = true;
  },
  true,
);
