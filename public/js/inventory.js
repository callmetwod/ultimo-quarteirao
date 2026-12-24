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
const carried = () => [...P.hands.filter(Boolean), ...pockets().flatMap((p) => p.it.inv)];
function stash(it) {
  const s = D[it.id].s;
  if (it.inv && it.inv.length) return false;
  for (const p of pockets())
    if (p.it !== it && s <= p.d.max && used(p.it.inv) + s <= p.d.cap) {
      p.it.inv.push(it);
      return true;
    }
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
