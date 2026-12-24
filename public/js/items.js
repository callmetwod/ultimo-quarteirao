'use strict';
// Catálogo de itens
// s = espaço ocupado (1 cabe no bolso do jeans, 5+ só nas mãos ou nas costas), kg = peso, h = mãos

const D = {
  agua: { n: "Garrafa d'água", s: 2, kg: 0.6, drink: 35, c: 0x6fb7e0 },
  refri: { n: 'Lata de refri', s: 1, kg: 0.35, drink: 18, c: 0xc0392b },
  feijao: { n: 'Lata de feijão', s: 2, kg: 0.45, food: 30, c: 0x9a9a9a },
  barra: { n: 'Barra de cereal', s: 1, kg: 0.05, food: 12, c: 0xd9a441 },
  maca: { n: 'Maçã', s: 1, kg: 0.18, food: 10, drink: 4, c: 0x9bbf3a },
  marmita: { n: 'Marmita', s: 3, kg: 0.7, food: 50, c: 0xd8d0b8 },
  atadura: { n: 'Atadura', s: 1, kg: 0.05, heal: 25, c: 0xf1ede2 },
  kit: { n: 'Kit médico', s: 3, kg: 0.9, heal: 70, c: 0xd64b42 },
  faca: {
    n: 'Faca de cozinha',
    s: 2,
    kg: 0.2,
    dmg: 22,
    reach: 1.3,
    cd: 0.45,
    noise: 2,
    c: 0xcfd4d8,
  },
  martelo: { n: 'Martelo', s: 2, kg: 0.8, dmg: 24, reach: 1.4, cd: 0.7, noise: 5, c: 0x6d5138 },
  taco: {
    n: 'Taco de beisebol',
    s: 5,
    kg: 1.1,
    h: 2,
    dmg: 34,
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
    reach: 1.8,
    cd: 1.25,
    noise: 7,
    kb: 0.5,
    c: 0xa23b2e,
  },
  pregos: { n: 'Caixa de pregos', s: 1, kg: 0.3, c: 0x70757a, uses: 12 },
  lencol: { n: 'Lençol', s: 3, kg: 0.5, c: 0xd3cdbd },
  tabua: { n: 'Tábua', s: 6, kg: 4, h: 2, c: 0x9c7546 },
  cargo: { n: 'Calça cargo', s: 3, kg: 0.7, wear: 'legs', cap: 8, max: 2, c: 0x4d5238 },
  jeans: { n: 'Calça jeans', s: 3, kg: 0.7, wear: 'legs', cap: 4, max: 1, c: 0x303b52 },
  jaqueta: {
    n: 'Jaqueta de couro',
    s: 4,
    kg: 1.4,
    wear: 'torso',
    cap: 3,
    max: 1,
    prot: 0.3,
    c: 0x3b2a20,
  },
  moletom: { n: 'Moletom', s: 3, kg: 0.6, wear: 'torso', cap: 2, max: 1, prot: 0.12, c: 0x555a63 },
  luvas: { n: 'Luvas de couro', s: 1, kg: 0.2, wear: 'hands', prot: 0.12, c: 0x6e4a2a },
  escolar: { n: 'Mochila escolar', s: 4, kg: 0.6, wear: 'back', cap: 10, max: 3, c: 0x2f5d7c },
  trilha: { n: 'Mochila de trilha', s: 5, kg: 1.5, wear: 'back', cap: 22, max: 5, c: 0x4a5a32 },
};
const mk = (id) => {
  const it = { id };
  if (D[id].uses) it.uses = D[id].uses;
  if (D[id].cap) it.inv = [];
  return it;
};
