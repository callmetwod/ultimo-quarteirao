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
  ['gun', () => gunInHands(), 'Aponte a câmera pro alvo e atire. O tiro chama o bairro inteiro'],
  ['night', () => time > 0.78, 'Anoiteceu. Feche portas, tape janelas e faça silêncio'],
  [
    'z',
    () => zombies.some((q) => !q.dead && Math.hypot(q.x - P.x, q.z - P.z) < 8),
    'Agachado, eles te veem bem menos. Se agarrarem, toque rápido',
  ],
];
let tipT = 4;
function tipsTick(dt) {
  if ((tipT -= dt) > 0 || msgT > 0 || grab) return;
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
