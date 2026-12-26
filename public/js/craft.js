'use strict';
// Rasgar, criar e livros. Regra da casa: só o que faria sentido na vida real.

Object.assign(D, {
  pano: { n: 'Tiras de pano', s: 1, kg: 0.1, c: 0xcfc6b0 },
  silenciador: { n: 'Silenciador de garrafa', s: 2, kg: 0.2, c: 0x6f8a7a },
  manual: { n: 'Caderno apreendido', s: 1, kg: 0.2, c: 0x7a2f2a, book: true },
  cartilha: { n: 'Cartilha de socorro', s: 1, kg: 0.2, c: 0x2f7a6a, book: true },
  almanaque: { n: 'Almanaque da roça', s: 1, kg: 0.2, c: 0x8a6a2a, book: true },
});
Object.assign(VALUE, { pano: 1, silenciador: 14, manual: 10, cartilha: 8, almanaque: 6 });
ITEM_MODELS.pano = (g) => {
  for (let i = 0; i < 3; i++)
    box(0.2, 0.02, 0.06, D.pano.c, i * 0.01, 0.02 + i * 0.022, (i - 1) * 0.05, g).rotation.y =
      i * 0.3;
};
ITEM_MODELS.silenciador = (g) => {
  cyl(0.06, 0.06, 0.2, D.silenciador.c, 0, 0.1, 0, g, 8);
  cyl(0.065, 0.065, 0.07, 0xcfc6b0, 0, 0.09, 0, g, 8);
};
for (const id of ['manual', 'cartilha', 'almanaque'])
  ITEM_MODELS[id] = (g) => {
    box(0.18, 0.05, 0.24, D[id].c, 0, 0.025, 0, g);
    box(0.16, 0.035, 0.22, 0xe8e0c8, 0.012, 0.025, 0, g);
  };

/* onde cada livro está: [nome do lugar, livro] */
const BOOKS = [
  ['Delegacia', 'manual'],
  ['Posto de Saúde', 'cartilha'],
  ['Venda do Seu Bento', 'almanaque'],
];
function placeBooks() {
  for (const [place, id] of BOOKS) {
    const i = HOUSES.findIndex((h) => h.name == place),
      inside = conts.filter((o) => houseAt(o.x, o.z) == i);
    if (!inside.some((o) => add2(o, mk(id)))) {
      const h = HOUSES[i];
      dropItem(mk(id), (h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2);
    } else inside.filter((o) => o.show).forEach(restock);
  }
}

const knowsBook = (id) => (P.books || []).includes(id);
const CRAFTS = [
  { n: 'Atadura', out: 'atadura', needs: { pano: 2 } },
  {
    n: 'Água filtrada e fervida',
    out: 'agua',
    needs: { suja: 1, pano: 1 },
    fire: true,
    book: 'almanaque',
  },
  { n: 'Kit médico', out: 'kit', needs: { atadura: 2, agua: 1 }, book: 'cartilha' },
  {
    n: 'Silenciador de garrafa',
    out: 'silenciador',
    needs: { garrafa: 1, pano: 2 },
    book: 'manual',
  },
];
const count = (id) => carried().filter((i) => i.id == id).length;
const needText = (r) =>
  Object.entries(r.needs)
    .map(([id, n]) => count(id) + '/' + n + ' ' + D[id].n.toLowerCase())
    .join(', ') + (r.fire ? ', isqueiro' : '');
const canMake = (r) =>
  Object.entries(r.needs).every(([id, n]) => count(id) >= n) && (!r.fire || count('isqueiro') > 0);

function make(r) {
  if (!canMake(r)) return say('Falta material: ' + needText(r));
  for (const [id, n] of Object.entries(r.needs))
    for (let i = 0; i < n; i++) removeFromMe(carrying(id));
  if (r.fire) {
    const lighter = carrying('isqueiro');
    if (--lighter.uses <= 0) removeFromMe(lighter);
  }
  give(r.out);
  snd('cloth', 0.7);
  say('Feito: ' + D[r.out].n);
}
/* tela própria: um cartão por receita, com o que tem e o que falta */
const BOOK_PLACE = Object.fromEntries(BOOKS.map(([place, id]) => [id, place]));
const el = (tag, cls, par, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  par.appendChild(e);
  return e;
};
function openCraft() {
  if (grab) return;
  closePanel();
  $('craft').hidden = false;
  drawCraft();
}
const closeCraft = () => ($('craft').hidden = true);
function drawCraft() {
  const list = $('craftList');
  list.replaceChildren();
  for (const r of CRAFTS) {
    const locked = r.book && !knowsBook(r.book),
      card = el('div', 'recipe' + (locked ? ' locked' : canMake(r) ? ' ready' : ''), list);
    el('img', null, card).src = thumb(r.out);
    el('b', null, card, locked ? '???' : D[r.out].n);
    const needs = el('p', null, card);
    if (locked) {
      el('span', null, needs, 'Ache o livro: ' + BOOK_PLACE[r.book]);
      continue;
    }
    for (const [id, n] of Object.entries(r.needs))
      el('span', count(id) >= n ? 'has' : 'lacks', needs, D[id].n + ' ' + count(id) + '/' + n);
    if (r.fire) el('span', count('isqueiro') ? 'has' : 'lacks', needs, 'Isqueiro');
    const go = el('button', null, card, 'Fazer');
    go.disabled = !canMake(r);
    go.onclick = () => {
      make(r);
      drawCraft();
    };
  }
}
$('craftShut').onclick = closeCraft;
$('bCraft').onpointerdown = (e) => {
  e.preventDefault();
  $('craft').hidden ? openCraft() : closeCraft();
};

/* ---------- saque rápido: arma das costas e da cintura ---------- */
const QUICK = [
  { key: 'sling', el: 'w1', fits: (it) => longW(it) },
  { key: 'holster', el: 'w2', fits: (it) => !!D[it.id].belt },
];
/* a arma daquele lugar: guardada nele, ou já na mão */
const slotItem = (q) => P.wear[q.key] || P.hands.find((it) => it && q.fits(it)) || null;
function quickDraw(n) {
  const q = QUICK[n],
    it = slotItem(q);
  if (grab || !it || !running || paused) return;
  closePanel();
  closeCraft();
  reloading = null;
  const hand = P.hands.indexOf(it);
  if (hand < 0) equip(it);
  else {
    // já está na mão: guarda de volta
    P.hands[hand] = null;
    putAway(it, hand);
    if (P.hands[hand] !== it) snd('pick', 0.6);
    else say(slingWhy(it));
  }
  refreshLook();
}
let quickKey = '';
function quickTick() {
  const items = QUICK.map(slotItem),
    key = items
      .map((it) => (it ? it.id + ':' + (it.load ?? '') + (P.hands.includes(it) ? '*' : '') : '-'))
      .join('|');
  if (key == quickKey) return;
  quickKey = key;
  QUICK.forEach((q, n) => {
    const b = $(q.el),
      it = items[n];
    b.hidden = !it;
    if (!it) return;
    b.querySelector('img').src = thumb(it.id);
    b.querySelector('em').textContent = D[it.id].gun ? it.load : '';
    b.classList.toggle('on', P.hands.includes(it));
  });
  document.body.classList.toggle('armed', items.some(Boolean));
}
QUICK.forEach((q, n) => {
  $(q.el).onpointerdown = (e) => {
    e.preventDefault();
    quickDraw(n);
  };
});
addEventListener('keydown', (e) => {
  if (e.code == 'Digit1') quickDraw(0);
  if (e.code == 'Digit2') quickDraw(1);
});

/* pano mole rasga na mão; calça grossa só com faca */
const TEAR = { lencol: false, moletom: false, jeans: true, cargo: true };
function tear(it, at) {
  if (TEAR[it.id] && !carrying('faca')) return say('Tecido grosso: só rasga com uma faca');
  if (it.inv) it.inv.forEach((x) => dropItem(x, P.x, P.z));
  detach(it, at);
  give('pano');
  give('pano');
  snd('cloth', 0.9, 1.3);
  say('Rasgou em tiras de pano');
  refreshLook();
}
/* botões a mais no item selecionado do inventário */
function craftButtons(it, at, btn) {
  if (it.id in TEAR) btn('Rasgar' + (TEAR[it.id] ? ' (faca)' : ''), null, () => tear(it, at));
  if (D[it.id].book)
    btn(knowsBook(it.id) ? 'Já li' : 'Ler', 'pick', () => {
      if (knowsBook(it.id)) return;
      P.books = [...(P.books || []), it.id];
      say(
        'Aprendeu: ' +
          CRAFTS.filter((r) => r.book == it.id)
            .map((r) => r.n)
            .join(', '),
      );
    });
  if (it.id == 'pistola' && !(it.sil > 0) && carrying('silenciador'))
    btn('Pôr silenciador', 'equip', () => {
      removeFromMe(carrying('silenciador'));
      it.sil = 15; // tiros até o pano se desfazer
    });
}
