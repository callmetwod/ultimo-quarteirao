'use strict';
// Painel de inventário e móveis

let sel = null,
  openCont = null,
  bagOpen = false;
function offsetView() {
  const w = innerWidth,
    h = innerHeight;
  if (w > h) C.setViewOffset(w, h, w * 0.33, 0, w, h);
  else C.setViewOffset(w, h, 0, h * 0.28, w, h);
}
const contSound = (o, way) => snd((o.kind == 'geladeira' ? 'fridge' : 'cab') + way, 0.7);
function closePanel() {
  $('craft').hidden = true;
  if (openCont) contSound(openCont, 'Close');
  else if (bagOpen) snd('bag', 0.4, 0.85);
  if (openCont) openCont.open = false;
  openCont = null;
  bagOpen = false;
  trading = null;
  $('panel').style.display = 'none';
  $('panel').className = '';
  sel = null;
  C.clearViewOffset();
}
/* ---------- painel em grade: VOCÊ de um lado, o móvel do outro ---------- */
const node = (tag, cls, par, txt) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  if (par) par.appendChild(e);
  return e;
};
const drops_ = new Map(); // elemento -> destino de arrastar
const tooSoon = () => performance.now() - openedAt < 400;
function refresh() {
  refreshLook();
  if (openCont) restock(openCont);
  if (bagOpen || openCont || trading) show();
}
/* tira o item de onde estiver e devolve uma função que desfaz */
function detach(it, from) {
  if (from.type == 'grid') {
    const i = from.list.indexOf(it),
      pos = { gx: it.gx, gy: it.gy, r: it.r };
    from.list.splice(i, 1);
    return () => from.list.splice(i, 0, Object.assign(it, pos));
  }
  const bag = from.type == 'hand' ? P.hands : P.wear;
  bag[from.key] = null;
  return () => (bag[from.key] = it);
}
const TRADE_DIM = [6, 5];
function moveItem(it, from, to, x, y) {
  const s = trading,
    buying = s && from.theirs && !to.theirs,
    offering = s && to.theirs && !from.theirs;
  if (buying && s.credit < valueOf(it)) return say('Falta crédito. Ofereça alguma coisa antes');
  if (offering && it.inv && it.inv.length) return say('Esvazie antes de oferecer');
  if (to.type == 'grid' && to.max && D[it.id].s > to.max)
    return say('Grande demais pra esse bolso');
  if (to.type == 'grid' && (it === to.holder || (to.pocket && it.inv && it.inv.length)))
    return say('Esvazie antes de guardar');
  const undo = detach(it, from);
  let ok = false;
  if (to.type == 'grid') {
    if (x != null)
      for (const r of [it.r || 0, it.r ? 0 : 1]) {
        const [w, h] = shape(it, r),
          cx = clamp(x, 0, to.dim[0] - w),
          cy = clamp(y, 0, to.dim[1] - h);
        if (freeAt(to.list, to.dim, it, cx, cy, r)) {
          to.list.push(Object.assign(it, { gx: cx, gy: cy, r }));
          ok = true;
          break;
        }
      }
    ok = ok || insert(to.list, to.dim, it);
  } else if (to.type == 'hand') ok = toHands(it);
  else if (to.type == 'sling' && canSling(it) && !P.wear.sling) {
    P.wear.sling = it;
    ok = true;
  } else if (to.type == 'holster' && D[it.id].belt && !P.wear.holster && P.wear.legs) {
    P.wear.holster = it;
    ok = true;
  }
  if (!ok) {
    undo();
    say(
      to.type == 'sling'
        ? slingWhy(it)
        : to.type == 'holster'
          ? 'Na cintura só vai pistola ou faca, e de calça'
          : to.mine
            ? FULL
            : to.type == 'grid'
              ? 'Não cabe aí'
              : 'Libere as mãos primeiro',
    );
  } else {
    if (buying) s.credit -= valueOf(it);
    if (offering) s.credit += sellValue(it);
    snd('pick', 0.6);
  }
  refresh();
}
function dragStart(e, tile, it, from) {
  e.preventDefault();
  const x0 = e.clientX,
    y0 = e.clientY;
  let ghost = null;
  const move = (ev) => {
    if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 9) return;
    if (!ghost) {
      ghost = tile.cloneNode(true);
      ghost.classList.add('ghost');
      ghost.style.width = tile.offsetWidth + 'px';
      ghost.style.height = tile.offsetHeight + 'px';
      document.body.appendChild(ghost);
      tile.classList.add('lifted');
    }
    ghost.style.left = ev.clientX - tile.offsetWidth / 2 + 'px';
    ghost.style.top = ev.clientY - tile.offsetHeight / 2 + 'px';
  };
  const up = (ev) => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    const gw = ghost && ghost.offsetWidth,
      gh = ghost && ghost.offsetHeight;
    ghost && ghost.remove();
    tile.classList.remove('lifted');
    if (tooSoon() || ev.type == 'pointercancel') return;
    if (!ghost) {
      sel = it;
      show();
      return;
    }
    let el = document.elementFromPoint(ev.clientX, ev.clientY);
    while (el && !drops_.has(el)) el = el.parentElement;
    if (!el) return;
    const to = drops_.get(el);
    if (to.type == 'grid') {
      const box_ = el.getBoundingClientRect(),
        cell_ = box_.width / to.dim[0];
      moveItem(
        it,
        from,
        to,
        Math.round((ev.clientX - gw / 2 - box_.left) / cell_),
        Math.round((ev.clientY - gh / 2 - box_.top) / cell_),
      );
    } else moveItem(it, from, to);
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
function tile(it, par, from, fixed) {
  const t = node('div', 'item' + (it === sel ? ' sel' : ''), par);
  const pic = node('img', null, t);
  pic.src = thumb(it.id);
  pic.alt = itemName(it);
  pic.draggable = false;
  const d = D[it.id],
    n = d.gun ? it.load : d.uses ? it.uses : it.inv && it.inv.length ? it.inv.length : null;
  if (n != null) node('em', null, t, n);
  // na troca, cada item mostra quanto custa (dele) ou quanto rende (seu)
  if (trading && from && from.type != 'worn')
    node('b', 'price', t, from.theirs ? valueOf(it) : '+' + sellValue(it));
  t.title = itemName(it);
  if (fixed)
    t.onclick = () => {
      if (tooSoon()) return;
      sel = it;
      show();
    };
  else t.onpointerdown = (e) => dragStart(e, t, it, from);
  return t;
}
/* grade: from descreve a lista */
function gridBox(par, title, from, info) {
  layout(from.list, from.dim);
  if (title) {
    const h = node('h4', null, par, title);
    if (info) node('small', null, h, info);
  }
  const g = node('div', 'grid', par);
  g.style.setProperty('--w', from.dim[0]);
  g.style.setProperty('--h', from.dim[1]);
  drops_.set(g, from);
  for (const it of from.list) {
    if (!(it.gx >= 0)) continue;
    const [w, hh] = shape(it),
      t = tile(it, g, from);
    t.style.gridColumn = it.gx + 1 + ' / span ' + w;
    t.style.gridRow = it.gy + 1 + ' / span ' + hh;
  }
  if (!from.list.length) node('span', 'empty', g, 'Vazio');
  const over = from.list.filter((it) => !(it.gx >= 0));
  if (over.length) {
    const o = node('div', 'slotrow', par);
    over.forEach((it) => tile(it, node('div', 'slot', o), from));
  }
}
function slot(par, label, it, from, fixed, drop) {
  const s = node('div', 'slot', par);
  node('label', null, s, label);
  if (it) tile(it, s, from, fixed);
  if (drop) drops_.set(s, drop);
}
function mineSide(par) {
  const hands = node('div', 'slotrow', par),
    two = P.hands[0] && D[P.hands[0].id].h == 2;
  [0, 1].forEach((i) => {
    if (two && i) return;
    slot(
      hands,
      two ? 'Duas mãos' : i ? 'Mão esq.' : 'Mão dir.',
      P.hands[i],
      { type: 'hand', key: i },
      false,
      { type: 'hand' },
    );
  });
  slot(hands, 'Costas', P.wear.sling, { type: 'sling', key: 'sling' }, false, { type: 'sling' });
  slot(hands, 'Cintura', P.wear.holster, { type: 'sling', key: 'holster' }, false, {
    type: 'holster',
  });
  for (const pk of pockets())
    gridBox(
      par,
      pk.n,
      {
        type: 'grid',
        list: pk.it.inv,
        dim: gridFor(pk.it),
        max: pk.d.max,
        pocket: true,
        mine: true,
      },
      'só item pequeno'.slice(0, pk.d.max < 3 ? 99 : 0),
    );
  node('h4', null, par, 'Vestindo');
  const worn = node('div', 'slotrow', par);
  for (const [k, n] of [
    ['torso', 'Tronco'],
    ['legs', 'Pernas'],
    ['hands', 'Luvas'],
    ['back', 'Mochila'],
  ])
    slot(
      worn,
      n + (P.wear[k] && D[P.wear[k].id].cap ? ' · ' + D[P.wear[k].id].cap : ''),
      P.wear[k],
      { type: 'worn', key: k },
      true,
    );
  bodyTable(par);
}
/* quanto a roupa segura em cada parte do corpo */
function bodyTable(par) {
  node('h4', null, par, 'Chance da roupa segurar o ataque');
  const t = node('div', 'body_', par);
  for (const head of ['', 'Mordida', 'Arranhão']) node('b', null, t, head);
  for (const [zone, z] of Object.entries(ZONES)) {
    node('span', null, t, z.n[0].toUpperCase() + z.n.slice(1));
    for (const k of [0, 1]) {
      const v = Math.round(protAt(zone, k) * 100),
        m = node('div', 'meter', t);
      node('i', null, m).style.width = v + '%';
      node('span', null, m, v ? v + '%' : 'nada');
    }
  }
}
/* onde está o item selecionado */
function whereIs(it) {
  if (trading && trading.items.includes(it))
    return { type: 'theirs', list: trading.items, dim: TRADE_DIM, theirs: true };
  if (openCont && openCont.items.includes(it)) return { type: 'cont' };
  const h = P.hands.indexOf(it);
  if (h >= 0) return { type: 'hand', key: h };
  for (const [k, w] of Object.entries(P.wear))
    if (w === it) return { type: k == 'sling' || k == 'holster' ? 'sling' : 'worn', key: k };
  for (const p of pockets())
    if (p.it.inv.includes(it)) return { type: 'grid', list: p.it.inv, dim: gridFor(p.it) };
  return null;
}
function actionBar(p) {
  const bar = node('div', 'bar_', p),
    at = sel && whereIs(sel);
  if (!at) {
    sel = null;
    node('p', 'hint', bar, 'Toque num item pra ver o que dá pra fazer, ou arraste pra mover.');
    return;
  }
  const it = sel,
    d = D[it.id],
    o = openCont,
    info = node('div', 'info_', bar);
  node('b', null, info, itemName(it));
  node(
    'small',
    null,
    info,
    (at.type == 'cont'
      ? o.k.n + ' · '
      : at.type == 'theirs'
        ? 'com ' + trading.name + ' · '
        : 'com você · ') +
      (d.dmg ? stats(d) + ' · ' : '') +
      (d.wear ? spaceText(d) + ' · ' : '') +
      weightOf(it).toFixed(1) +
      ' kg' +
      (d.gun ? ' · ' + it.load + ' bala(s)' : ''),
  );
  if (d.cover) node('small', 'cover', info, 'Vestida, segura o ataque em: ' + coverText(d));
  else if (d.wear) node('small', 'cover', info, 'não protege de mordida nem arranhão');
  const row = node('div', 'btns', bar);
  const btn = (txt, sound, fn, main) => {
    const b = node('button', main ? 'main' : '', row, txt);
    b.onclick = () => {
      if (tooSoon()) return;
      if (sound) snd(sound, 0.6);
      fn();
      refresh();
    };
  };
  if (trading) {
    const s = trading;
    if (at.type == 'theirs')
      btn(
        '← Pegar (−' + valueOf(it) + ')',
        null,
        () => {
          if (s.credit < valueOf(it)) return say('Falta crédito. Ofereça alguma coisa antes');
          if (!take(it)) return say(noRoom(it));
          s.items.splice(s.items.indexOf(it), 1);
          s.credit -= valueOf(it);
          snd('pick', 0.6);
        },
        true,
      );
    else if (at.type != 'worn')
      btn(
        'Oferecer (+' + sellValue(it) + ') →',
        null,
        () => moveItem(it, at, { type: 'grid', list: s.items, dim: TRADE_DIM, theirs: true }),
        true,
      );
    return;
  }
  if (at.type == 'cont') {
    btn(
      '← Pegar',
      'pick',
      () => {
        if (take(it)) o.items.splice(o.items.indexOf(it), 1);
        else say(noRoom(it));
      },
      true,
    );
    return;
  }
  if (o)
    btn(
      'Guardar: ' + o.k.n + ' →',
      'pick',
      () => {
        const undo = detach(it, at.type == 'worn' || at.type == 'sling' ? at : at);
        if (!add2(o, it)) {
          undo();
          say('Sem espaço aqui');
        }
      },
      true,
    );
  if (at.type != 'worn') craftButtons(it, at, btn);
  if (at.type == 'worn') {
    btn('Tirar', 'wear', () => {
      if (it.inv) {
        it.inv.forEach((x) => dropItem(x, P.x, P.z));
        it.inv = [];
      }
      P.wear[at.key] = null;
      if (!toHands(it)) dropItem(it, P.x, P.z);
    });
    return;
  }
  if (d.food || d.drink || d.heal)
    btn(useLabel(it), d.heal ? 'wear' : 'pick', () => consume(it), !o);
  if (d.dmg && P.hands[0] !== it)
    btn(at.type == 'sling' ? 'Sacar' : 'Equipar', null, () => equip(it), !o);
  if (d.wear) btn('Vestir', 'wear', () => wearItem(it), !o);
  if (at.type == 'hand') {
    const place = holds(it);
    if (place)
      btn(place == 'sling' ? 'Nas costas' : 'Na cintura', 'pick', () => {
        detach(it, at);
        P.wear[place] = it;
      });
    else if (longW(it)) btn('Nas costas', null, () => say(slingWhy(it)));
    btn(o ? 'Pro bolso' : 'Guardar', 'pick', () => {
      const undo = detach(it, at);
      if (!stash(it)) {
        undo();
        say(FULL);
      }
    });
  }
  if (at.type == 'grid') {
    if (!d.dmg)
      btn('Segurar', 'pick', () => {
        const undo = detach(it, at);
        if (!toHands(it)) {
          undo();
          say('Libere uma mão primeiro');
        }
      });
    if (shape(it)[0] != shape(it)[1])
      btn('Girar', null, () => {
        const r = it.r ? 0 : 1;
        if (freeAt(at.list, at.dim, it, it.gx, it.gy, r)) it.r = r;
        else say('Sem espaço pra girar');
      });
  }
  btn('Largar no chão', 'drop', () => {
    detach(it, at);
    dropItem(it, P.x, P.z);
  });
}
/* cada lado usa o quadrado maior que couber na largura dele */
function fitCells(p) {
  for (const side of p.querySelectorAll('.side')) {
    const wide = Math.max(
      0,
      ...[...side.querySelectorAll('.grid')].map((g) => +g.style.getPropertyValue('--w')),
    );
    if (wide)
      side.style.setProperty(
        '--cell',
        clamp(Math.floor((side.clientWidth - 16) / wide), 29, 42) + 'px',
      );
  }
}
function show() {
  const p = $('panel'),
    scroll = [...p.querySelectorAll('.side')].map((e) => e.scrollTop);
  p.style.display = 'flex';
  p.className = 'inv';
  p.innerHTML = '';
  drops_.clear();
  // sem título em cima: o nome vai na faixa de cada lado, e sobra altura pros espaços
  const cols = node('div', 'cols', p),
    mine = node('section', 'side mine', cols),
    myHead = node(
      'h3',
      null,
      mine,
      (trading ? 'SEU' : openCont ? 'COM VOCÊ' : 'NO CORPO E NAS MÃOS') +
        ' · ' +
        load().toFixed(1) +
        ' KG',
    );
  let last = myHead;
  mineSide(mine);
  if (openCont) {
    const other = node('section', 'side other', cols);
    last = node('h3', null, other, openCont.k.n.toUpperCase());
    gridBox(other, null, {
      type: 'grid',
      list: openCont.items,
      dim: openCont.k.grid,
    });
  }
  if (trading) {
    const other = node('section', 'side other', cols);
    last = node('h3', null, other, trading.name.toUpperCase() + ' · CRÉDITO ' + trading.credit);
    gridBox(
      other,
      'Tudo vale ' +
        trading.items.reduce((n, it) => n + valueOf(it), 0) +
        ' · arraste pra oferecer (+) ou pegar',
      {
        type: 'grid',
        list: trading.items,
        dim: TRADE_DIM,
        theirs: true,
      },
    );
  }
  if (!trading && !openCont)
    node('button', 'shut', last, 'Criar').onclick = () => !tooSoon() && openCraft();
  node('button', 'shut', last, 'Fechar').onclick = () => !tooSoon() && closePanel();
  fitCells(p);
  actionBar(p);
  [...p.querySelectorAll('.side')].forEach((e, i) => (e.scrollTop = scroll[i] || 0));
}
