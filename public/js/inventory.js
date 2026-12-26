'use strict';
// Mãos, bolsos, mochila e peso

const used = (l) => l.reduce((a, i) => a + D[i.id].s, 0);
const weightOf = (it) =>
  !it ? 0 : D[it.id].kg + (it.inv ? it.inv.reduce((a, i) => a + weightOf(i), 0) : 0);
const load = () => [...P.hands, ...Object.values(P.wear)].reduce((a, i) => a + weightOf(i), 0);
const pockets = () =>
  [
    ['legs', 'Bolsos da calça'],
    ['torso', 'Bolsos do agasalho'],
    ['back', 'Mochila'],
  ]
    .filter(([k]) => P.wear[k])
    .map(([k, n]) => ({ it: P.wear[k], n, d: D[P.wear[k].id] }));
const FULL = 'Você não tem espaço. Libere o inventário ou fique com as mãos livres';
const noRoom = (it) =>
  D[it.id].h == 2 ? 'Essa precisa das duas mãos: libere as mãos pra pegar' : FULL;
const carried = () => [...P.hands.filter(Boolean), ...pockets().flatMap((p) => p.it.inv)];
/* ---------- grade ---------- */
const shape = (it, r = it.r) => {
  const [w, h] = SHAPE[it.id] || [1, 1];
  return r ? [h, w] : [w, h];
};
const gridFor = (holder) => POCKET[holder.id];
function freeAt(list, [W, H], it, x, y, r) {
  const [w, h] = shape(it, r);
  if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
  return !list.some((o) => {
    if (o === it || !(o.gx >= 0)) return false;
    const [ow, oh] = shape(o);
    return x < o.gx + ow && x + w > o.gx && y < o.gy + oh && y + h > o.gy;
  });
}
function spot(list, dim, it) {
  for (const r of [0, 1])
    for (let y = 0; y < dim[1]; y++)
      for (let x = 0; x < dim[0]; x++)
        if (freeAt(list, dim, it, x, y, r)) return { gx: x, gy: y, r };
  return null;
}
/* coloca na grade; se não achar buraco, arruma tudo de novo do maior pro menor */
function insert(list, dim, it) {
  layout(list, dim);
  let at = spot(list, dim, it);
  if (!at) {
    const before = [...list, it].map((o) => [o, o.gx, o.gy, o.r]),
      area = (o) => shape(o)[0] * shape(o)[1],
      done = [];
    const all = [...list, it].sort((a, b) => area(b) - area(a));
    const ok = all.every((o) => {
      const p = spot(done, dim, o);
      if (p) done.push(Object.assign(o, p));
      return p;
    });
    if (!ok) {
      before.forEach(([o, gx, gy, r]) => Object.assign(o, { gx, gy, r }));
      return false;
    }
  } else Object.assign(it, at);
  list.push(it);
  return true;
}
/* itens sem lugar válido (save antigo) ganham um; o que não couber fica com gx -1 */
function layout(list, dim) {
  place(list, dim);
  // sobrou item fora da grade: arruma tudo de novo, os grandes primeiro
  if (list.some((it) => !(it.gx >= 0))) {
    list.forEach((it) => (it.gx = -1));
    place(
      [...list].sort((a, b) => D[b.id].s - D[a.id].s),
      dim,
    );
  }
}
function place(list, dim) {
  const done = [];
  for (const it of list) {
    if (!(it.gx >= 0 && freeAt(done, dim, it, it.gx, it.gy, it.r))) {
      it.gx = -1;
      Object.assign(it, spot(done, dim, it) || {});
    }
    done.push(it);
  }
}
function stash(it) {
  const s = D[it.id].s;
  if (it.inv && it.inv.length) return false;
  for (const p of pockets())
    if (p.it !== it && s <= p.d.max && insert(p.it.inv, gridFor(p.it), it)) return true;
  return false;
}
function toHands(it) {
  const two = D[it.id].h == 2;
  if (two) {
    if (P.hands[0] || P.hands[1]) return false;
    P.hands[0] = it;
    return true;
  }
  if (P.hands[0] && D[P.hands[0].id].h == 2) return false;
  const i = P.hands.indexOf(null);
  if (i < 0) return false;
  P.hands[i] = it;
  return true;
}
function take(it) {
  return stash(it) || toHands(it);
}
function removeFromMe(it) {
  const h = P.hands.indexOf(it);
  if (h >= 0) {
    P.hands[h] = null;
    return;
  }
  for (const p of pockets()) {
    const i = p.it.inv.indexOf(it);
    if (i >= 0) {
      p.it.inv.splice(i, 1);
      return;
    }
  }
}
/* entrega um item; sem espaço, cai no chão */
function give(id) {
  const it = mk(id);
  if (!take(it)) dropItem(it, P.x, P.z);
  refreshLook();
}
const carrying = (id) => carried().find((i) => i.id == id);
