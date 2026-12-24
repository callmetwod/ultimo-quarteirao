'use strict';
// Grade, A*, visão e colisão

const G = 2 * N + 1,
  cell = (v) => clamp(Math.round(v), -N, N) + N;
let grid = [];
function makeGrid() {
  grid = new Array(G * G).fill(null);
  for (const o of solids) {
    if (passable(o)) continue;
    for (let x = cell(o.x - o.hw + 0.2); x <= cell(o.x + o.hw - 0.2); x++)
      for (let z = cell(o.z - o.hd + 0.2); z <= cell(o.z + o.hd - 0.2); z++) grid[z * G + x] = o;
  }
}
const passable = (o) => o.type && (o.broken || (o.open && !o.planks));
const breakable = (o) => o && (o.type || o.kind);
function heapPush(h, item) {
  let i = h.push(item) - 1;
  while (i && h[(i - 1) >> 1][0] > item[0]) {
    h[i] = h[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  h[i] = item;
}
function heapPop(h) {
  const top = h[0],
    last = h.pop();
  if (h.length) {
    let i = 0;
    for (let c = 1; c < h.length; c = i * 2 + 1) {
      if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++;
      if (h[c][0] >= last[0]) break;
      h[i] = h[c];
      i = c;
    }
    h[i] = last;
  }
  return top;
}
// Sem permissão pra arrombar, leva até o ponto alcançável mais próximo do alvo
function path(ax, az, bx, bz, smash) {
  const s = cell(az) * G + cell(ax),
    t = cell(bz) * G + cell(bx),
    cost = new Map([[s, 0]]),
    from = new Map(),
    open = [[0, s]];
  let it = 0,
    best = s,
    bestDist = Math.abs((s % G) - (t % G)) + Math.abs(((s / G) | 0) - ((t / G) | 0));
  while (open.length && it++ < 2600) {
    const c = heapPop(open)[1];
    if (c == t) break;
    const cx = c % G,
      cz = (c / G) | 0;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = cx + dx,
        z = cz + dz;
      if (x < 0 || z < 0 || x >= G || z >= G) continue;
      const n = z * G + x,
        o = grid[n];
      if (o && (!smash || !breakable(o)) && (n != t || !smash)) continue;
      const g = cost.get(c) + 1 + (o ? 14 + (o.planks || 0) * 8 : 0);
      if (!cost.has(n) || g < cost.get(n)) {
        cost.set(n, g);
        from.set(n, c);
        const left = Math.abs(x - (t % G)) + Math.abs(z - ((t / G) | 0));
        if (left < bestDist) {
          best = n;
          bestDist = left;
        }
        heapPush(open, [g + left, n]);
      }
    }
  }
  const out = [];
  for (let c = from.has(t) ? t : best; c != s; c = from.get(c))
    out.unshift([(c % G) - N, ((c / G) | 0) - N]);
  return out;
}
// vidro só deixa ver sem tábua e sem lençol
const seeThrough = (o) => (o.type == 'window' ? !o.planks && !o.curtain : !o.type && o.sight);
function sees(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz);
  for (let t = 0.5; t < d; t += 0.4) {
    const x = a.x + (dx * t) / d,
      z = a.z + (dz * t) / d;
    const o = grid[cell(z) * G + cell(x)];
    if (o && !seeThrough(o)) return false;
  }
  return true;
}

function collide(o, r, dx, dz) {
  for (const axis of [0, 1]) {
    const nx = o.x + (axis ? 0 : dx),
      nz = o.z + (axis ? dz : 0);
    let hit = false;
    for (const s of solids) {
      if (passable(s) || s === P.drag) continue;
      if (Math.abs(nx - s.x) < s.hw + r && Math.abs(nz - s.z) < s.hd + r) {
        /* se já está dentro (móvel solto em cima), deixa sair */
        if (Math.abs(o.x - s.x) < s.hw + r && Math.abs(o.z - s.z) < s.hd + r) continue;
        hit = true;
        break;
      }
    }
    if (!hit) {
      o.x = nx;
      o.z = nz;
    }
  }
}
