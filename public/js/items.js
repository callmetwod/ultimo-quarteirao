'use strict';
// Catálogo de itens
// s = espaço ocupado (1 cabe no bolso do jeans, 5+ só nas mãos ou nas costas), kg = peso, h = mãos

const D = {
  agua: { n: "Garrafa d'água", s: 2, kg: 0.6, drink: 35, leaves: 'garrafa', c: 0x6fb7e0 },
  garrafa: { n: 'Garrafa vazia', s: 2, kg: 0.1, c: 0x9fb8c4 },
  suja: { n: 'Água suja', s: 2, kg: 0.6, drink: 30, sick: true, leaves: 'garrafa', c: 0x8a7a55 },
  arroz: { n: 'Arroz cru', s: 2, kg: 0.5, c: 0xe6dfc8 },
  arrozc: { n: 'Arroz cozido', s: 3, kg: 0.7, food: 55, spoil: 2, c: 0xf0ead6 },
  feijaoq: { n: 'Feijão quente', s: 2, kg: 0.45, food: 45, spoil: 1, c: 0x6b3b2a },
  prato: { n: 'Arroz com feijão', s: 3, kg: 0.8, food: 85, spoil: 1.5, c: 0xf0ead6 },
  isqueiro: { n: 'Isqueiro', s: 1, kg: 0.05, uses: 15, c: 0xd1482f },
  pistola: {
    n: 'Pistola 9mm',
    s: 2,
    kg: 1,
    dmg: 14,
    dur: 80,
    reach: 1.2,
    cd: 0.7,
    noise: 3,
    gun: { mag: 12, ammo: 'municao', dmg: 55, range: 17, cd: 0.45, noise: 30, reload: 1.6 },
    c: 0x2b2e33,
  },
  espingarda: {
    n: 'Espingarda',
    s: 5,
    kg: 3.4,
    h: 2,
    dmg: 26,
    dur: 90,
    reach: 1.6,
    cd: 1,
    noise: 4,
    kb: 0.5,
    gun: {
      mag: 2,
      ammo: 'cartucho',
      dmg: 130,
      range: 10,
      cd: 0.9,
      noise: 40,
      reload: 2.2,
      spread: true,
    },
    c: 0x4a3222,
  },
  municao: { n: 'Munição 9mm', s: 1, kg: 0.2, uses: 15, c: 0xc9a227 },
  cartucho: { n: 'Cartuchos', s: 1, kg: 0.25, uses: 6, c: 0xb5402f },
  galao: { n: 'Galão de gasolina', s: 5, kg: 6, c: 0xb03a2e },
  refri: { n: 'Lata de guaraná', s: 1, kg: 0.35, drink: 18, c: 0x2f8a46 },
  feijao: { n: 'Lata de feijão', s: 2, kg: 0.45, food: 30, c: 0x9a9a9a },
  barra: { n: 'Barra de cereal', s: 1, kg: 0.05, food: 12, c: 0xd9a441 },
  maca: { n: 'Maçã', s: 1, kg: 0.18, food: 10, drink: 4, spoil: 3, c: 0x9bbf3a },
  marmita: { n: 'Marmita', s: 3, kg: 0.7, food: 50, spoil: 1.5, c: 0xd8d0b8 },
  atadura: { n: 'Atadura', s: 1, kg: 0.05, heal: 25, c: 0xf1ede2 },
  kit: { n: 'Kit médico', s: 3, kg: 0.9, heal: 70, c: 0xd64b42 },
  faca: {
    n: 'Faca de cozinha',
    s: 2,
    kg: 0.2,
    dmg: 22,
    dur: 40,
    reach: 1.3,
    cd: 0.45,
    noise: 2,
    c: 0xcfd4d8,
  },
  martelo: {
    n: 'Martelo',
    s: 2,
    kg: 0.8,
    dmg: 24,
    dur: 90,
    reach: 1.4,
    cd: 0.7,
    noise: 5,
    c: 0x6d5138,
  },
  taco: {
    n: 'Taco de beisebol',
    s: 5,
    kg: 1.1,
    h: 2,
    dmg: 34,
    dur: 60,
    reach: 1.9,
    cd: 0.85,
    noise: 6,
    kb: 0.7,
    c: 0xb98a52,
  },
  pedecabra: {
    n: 'Pé de cabra',
    s: 4,
    kg: 2.2,
    dmg: 36,
    dur: 150,
    reach: 1.6,
    cd: 0.9,
    noise: 6,
    kb: 0.4,
    c: 0x8c2f2f,
  },
  machado: {
    n: 'Machado',
    s: 5,
    kg: 2.8,
    h: 2,
    dmg: 70,
    dur: 80,
    reach: 1.8,
    cd: 1.25,
    noise: 7,
    kb: 0.5,
    c: 0xa23b2e,
  },
  pregos: { n: 'Caixa de pregos', s: 1, kg: 0.3, c: 0x70757a, uses: 12 },
  lencol: { n: 'Lençol', s: 3, kg: 0.5, c: 0xd3cdbd },
  tabua: { n: 'Tábua', s: 6, kg: 4, h: 2, c: 0x9c7546 },
  cargo: {
    n: 'Calça cargo',
    s: 3,
    kg: 0.7,
    wear: 'legs',
    cap: 8,
    max: 2,
    cover: { perna: [0.35, 0.65] },
    c: 0x4d5238,
  },
  jeans: {
    n: 'Calça jeans',
    s: 3,
    kg: 0.7,
    wear: 'legs',
    cap: 4,
    max: 1,
    cover: { perna: [0.3, 0.6] },
    c: 0x303b52,
  },
  jaqueta: {
    n: 'Jaqueta de couro',
    s: 4,
    kg: 1.4,
    wear: 'torso',
    cap: 3,
    max: 1,
    cover: { braco: [0.6, 0.9], tronco: [0.55, 0.8] },
    c: 0x3b2a20,
  },
  moletom: {
    n: 'Moletom',
    s: 3,
    kg: 0.6,
    wear: 'torso',
    cap: 2,
    max: 1,
    cover: { braco: [0.25, 0.5], tronco: [0.2, 0.45] },
    c: 0x555a63,
  },
  luvas: {
    n: 'Luvas de couro',
    s: 1,
    kg: 0.2,
    wear: 'hands',
    cover: { mao: [0.55, 0.85] },
    c: 0x6e4a2a,
  },
  escolar: { n: 'Mochila escolar', s: 4, kg: 0.6, wear: 'back', cap: 10, max: 3, c: 0x2f5d7c },
  trilha: { n: 'Mochila de trilha', s: 5, kg: 1.5, wear: 'back', cap: 22, max: 5, c: 0x4a5a32 },
};
/* formato de cada item na grade: [largura, altura] */
const SHAPE = {
  agua: [1, 2],
  garrafa: [1, 2],
  suja: [1, 2],
  arroz: [1, 2],
  arrozc: [2, 1],
  prato: [2, 2],
  pistola: [2, 1],
  galao: [2, 3],
  marmita: [2, 2],
  kit: [2, 2],
  faca: [1, 2],
  martelo: [1, 2],
  taco: [1, 5],
  pedecabra: [1, 4],
  machado: [2, 4],
  espingarda: [1, 5],
  lencol: [2, 2],
  tabua: [1, 6],
  cargo: [2, 2],
  jeans: [2, 2],
  jaqueta: [2, 3],
  moletom: [2, 2],
  escolar: [3, 3],
  trilha: [4, 4],
};
/* grade de cada bolso ou mochila */
const POCKET = {
  jeans: [4, 1],
  cargo: [4, 2],
  jaqueta: [3, 1],
  moletom: [2, 1],
  escolar: [4, 3],
  trilha: [5, 5],
};
for (const [id, g] of Object.entries(POCKET)) D[id].cap = g[0] * g[1];
/* onde a mordida ou o arranhão pega, com a chance de cada lugar */
const ZONES = {
  braco: { n: 'braços', one: 'no braço', w: 0.4 },
  mao: { n: 'mãos', one: 'na mão', w: 0.2 },
  tronco: { n: 'tronco', one: 'no tronco', w: 0.2 },
  perna: { n: 'pernas', one: 'na perna', w: 0.12 },
  pescoco: { n: 'pescoço', one: 'no pescoço', w: 0.08 },
};
/* k = 0 mordida, 1 arranhão */
const protAt = (zone, k = 0) =>
  1 - Object.values(P.wear).reduce((a, w) => a * (1 - ((w && D[w.id].cover?.[zone]?.[k]) || 0)), 1);
const protTotal = (k = 0) =>
  Object.entries(ZONES).reduce((a, [z, { w }]) => a + w * protAt(z, k), 0);
function rollZone() {
  let r = Math.random();
  for (const [z, { w }] of Object.entries(ZONES)) if ((r -= w) < 0) return z;
  return 'braco';
}
/* "A Jaqueta" que cobre o lugar */
const pieceAt = (zone) => {
  const w = Object.values(P.wear).find((w) => w && D[w.id].cover?.[zone]);
  return w
    ? (w.id == 'moletom' ? 'O ' : w.id == 'luvas' ? 'A luva' : 'A ') +
        (w.id == 'luvas' ? '' : D[w.id].n.toLowerCase())
    : 'A sorte';
};
const spaceText = (d) =>
  d.cap ? d.cap + ' espaços (itens até tamanho ' + d.max + ')' : 'sem espaço pra guardar';
/* texto curto do que a peça protege */
const coverText = (d) =>
  Object.entries(d.cover || {})
    .map(
      ([z, [bite, scratch]]) =>
        ZONES[z].n +
        ' (' +
        Math.round(bite * 100) +
        '% da mordida, ' +
        Math.round(scratch * 100) +
        '% do arranhão)',
    )
    .join(' e ');
D.espingarda.strap = true; // tem bandoleira
D.pistola.belt = D.faca.belt = true; // vai na cintura
const mk = (id) => {
  const it = { id };
  if (D[id].uses) it.uses = D[id].uses;
  if (D[id].dur) it.dur = D[id].dur;
  if (D[id].cap) it.inv = [];
  if (D[id].gun) it.load = Math.floor(rnd(0, D[id].gun.mag / 2 + 1));
  return it;
};
