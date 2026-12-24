'use strict';
// Dicas na primeira vez e mapa do bairro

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

function drawMap() {
  const c = $('map'),
    g = c.getContext('2d'),
    k = c.width / (2 * N),
    px = (v) => (v + N) * k;
  g.fillStyle = '#26301f';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#3a3d41';
  g.fillRect(px(-2), 0, 4 * k, c.height);
  g.fillRect(0, px(0.5), c.width, 3 * k);
  g.font = '11px system-ui';
  g.textAlign = 'center';
  HOUSES.forEach((h, i) => {
    g.fillStyle = i === P.base ? '#c9a45c' : '#7d776b';
    g.fillRect(px(h.x0), px(h.z0), (h.x1 - h.x0) * k, (h.z1 - h.z0) * k);
    const name = i === P.base ? 'Base' : h.name || (i == 0 ? 'Abrigo' : i == 3 ? 'Galpão' : '');
    if (!name) return;
    g.fillStyle = '#fff';
    g.fillText(name, px((h.x0 + h.x1) / 2), px((h.z0 + h.z1) / 2) + 4);
  });
  g.fillStyle = '#ff6a4d';
  g.save();
  g.translate(px(P.x), px(P.z));
  g.rotate(-P.yaw);
  g.beginPath();
  g.moveTo(0, 8);
  g.lineTo(5, -5);
  g.lineTo(-5, -5);
  g.fill();
  g.restore();
}
