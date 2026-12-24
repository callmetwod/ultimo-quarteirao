'use strict';
// Painel de inventário e móveis

let openCont = null,
  bagOpen = false;
function offsetView() {
  const w = innerWidth,
    h = innerHeight;
  if (w > h) C.setViewOffset(w, h, w * 0.25, 0, w, h);
  else C.setViewOffset(w, h, 0, h * 0.28, w, h);
}
const contSound = (o, way) => snd((o.kind == 'geladeira' ? 'fridge' : 'cab') + way, 0.7);
function closePanel() {
  if (openCont) contSound(openCont, 'Close');
  else if (bagOpen) snd('bag', 0.4, 0.85);
  if (openCont) openCont.open = false;
  openCont = null;
  bagOpen = false;
  $('panel').style.display = 'none';
  C.clearViewOffset();
}
function show() {
  const p = $('panel');
  p.style.display = 'block';
  p.innerHTML = '';
  const el = (t, txt, par) => {
    const e = document.createElement(t);
    if (txt != null) e.textContent = txt;
    (par || p).appendChild(e);
    return e;
  };
  const btn = (txt, fn, par) => {
    const b = el('button', txt, par);
    b.onclick = () => {
      if (performance.now() - openedAt < 400) return;
      const sound = { Vestir: 'wear', Tirar: 'wear', Largar: 'drop', Fechar: null, Equipar: null };
      const kind = txt in sound ? sound[txt] : txt == 'Usar' ? 'wear' : 'pick';
      if (kind) snd(kind, 0.6);
      fn();
      refreshLook();
      if (openCont) restock(openCont);
      if (bagOpen || openCont) show();
    };
    return b;
  };
  const slots = (u, c) => {
    const d = el('div');
    d.className = 'slots';
    d.setAttribute('aria-label', u + ' de ' + c + ' espaços');
    for (let i = 0; i < c; i++) {
      const b = el('b', null, d);
      if (i < u) b.className = 'f';
    }
  };
  const row = (it, sub) => {
    const r = el('div');
    r.className = 'it';
    const s = el('span', D[it.id].n + (it.uses ? ' (' + it.uses + ')' : ''), r),
      d = D[it.id];
    el(
      'small',
      sub ||
        (d.dmg ? stats(d) + ' · ' : '') +
          'espaço ' +
          (d.s > 5 ? 'mãos' : d.s) +
          ' · ' +
          weightOf(it).toFixed(1) +
          ' kg' +
          (d.h == 2 && !d.dmg ? ' · 2 mãos' : ''),
      s,
    );
    return r;
  };
  const head = el('h2', openCont ? openCont.k.n : 'Inventário · ' + load().toFixed(1) + ' kg');
  btn('Fechar', closePanel, head);
  if (openCont) {
    const o = openCont;
    slots(used(o.items), o.k.cap);
    if (!o.items.length) el('h3', 'Vazio');
    o.items.forEach((it) => {
      const r = row(it);
      btn(
        'Pegar',
        () => {
          if (take(it)) o.items.splice(o.items.indexOf(it), 1);
          else say(D[it.id].h == 2 ? 'Precisa das duas mãos livres' : 'Não cabe em você agora');
        },
        r,
      );
    });
    el('h3', 'Com você (toque em Guardar pra deixar aqui)');
    carried().forEach((it) => {
      const r = row(it);
      btn(
        'Guardar',
        () => {
          if (add2(o, it)) removeFromMe(it);
          else say('Sem espaço aqui');
        },
        r,
      );
    });
    Object.entries(P.wear).forEach(([k, it]) => {
      if (it && k == 'back') {
        const r = row(it, 'vestindo');
        btn(
          'Guardar',
          () => {
            if (add2(o, it)) P.wear[k] = null;
            else say('Sem espaço aqui');
          },
          r,
        );
      }
    });
    return;
  }
  const acts = (it, r, inHand) => {
    const d = D[it.id];
    if (d.food || d.drink)
      btn(
        d.food ? 'Comer' : 'Beber',
        () => {
          P.food = Math.min(100, P.food + (d.food || 0));
          P.water = Math.min(100, P.water + (d.drink || 0));
          removeFromMe(it);
        },
        r,
      );
    if (d.heal)
      btn(
        'Usar',
        () => {
          P.bleed = false;
          P.hp = Math.min(100, P.hp + d.heal);
          removeFromMe(it);
        },
        r,
      );
    if (d.dmg && P.hands[0] !== it) btn('Equipar', () => equip(it), r);
    if (inHand && longW(it) && !P.wear.sling)
      btn(
        'Nas costas',
        () => {
          P.hands[P.hands.indexOf(it)] = null;
          P.wear.sling = it;
        },
        r,
      );
    if (d.wear)
      btn(
        'Vestir',
        () => {
          const old = P.wear[d.wear];
          removeFromMe(it);
          P.wear[d.wear] = it;
          if (old) {
            if (old.inv) {
              while (old.inv.length) {
                const x = old.inv[0],
                  s = D[x.id].s;
                if (it.inv && s <= d.max && used(it.inv) + s <= d.cap) it.inv.push(x);
                else dropItem(x, P.x, P.z);
                old.inv.shift();
              }
            }
            if (!toHands(old) && !stash(old)) dropItem(old, P.x, P.z);
          }
        },
        r,
      );
    if (inHand) {
      btn(
        'Guardar',
        () => {
          const i = P.hands.indexOf(it);
          P.hands[i] = null;
          if (!stash(it)) {
            P.hands[i] = it;
            say('Não cabe nos bolsos nem na mochila');
          }
        },
        r,
      );
    } else if (!d.dmg)
      btn(
        'Segurar',
        () => {
          removeFromMe(it);
          if (!toHands(it)) {
            stash(it);
            say('Mãos ocupadas');
          }
        },
        r,
      );
    btn(
      'Largar',
      () => {
        removeFromMe(it);
        dropItem(it, P.x, P.z);
      },
      r,
    );
  };
  el('h3', 'Mãos');
  if (!P.hands[0] && !P.hands[1]) el('small', 'Vazias');
  P.hands.forEach((it, i) => {
    if (it)
      acts(
        it,
        row(it, D[it.id].h == 2 ? 'nas duas mãos' : i ? 'mão esquerda' : 'mão direita'),
        true,
      );
  });
  for (const pk of pockets()) {
    el('h3', pk.n + ' · ' + used(pk.it.inv) + '/' + pk.d.cap + ' · item até tamanho ' + pk.d.max);
    slots(used(pk.it.inv), pk.d.cap);
    pk.it.inv.forEach((it) => acts(it, row(it), false));
  }
  if (P.wear.sling) {
    const it = P.wear.sling;
    el('h3', 'Nas costas');
    const r = row(it);
    btn('Equipar', () => equip(it), r);
    btn(
      'Largar',
      () => {
        P.wear.sling = null;
        dropItem(it, P.x, P.z);
      },
      r,
    );
  }
  el('h3', 'Vestindo');
  Object.entries(P.wear).forEach(([k, it]) => {
    if (!it || k == 'sling') return;
    const r = row(
      it,
      D[it.id].prot
        ? 'proteção ' + Math.round(D[it.id].prot * 100) + '%'
        : D[it.id].cap
          ? D[it.id].cap + ' espaços'
          : '',
    );
    btn(
      'Tirar',
      () => {
        if (it.inv) {
          it.inv.forEach((x) => dropItem(x, P.x, P.z));
          it.inv = [];
        }
        P.wear[k] = null;
        if (!toHands(it)) dropItem(it, P.x, P.z);
      },
      r,
    );
  });
}
