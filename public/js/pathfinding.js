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
function path(ax, az, bx, bz) {
  const s = cell(az) * G + cell(ax),
    t = cell(bz) * G + cell(bx),
    cost = new Map([[s, 0]]),
    from = new Map(),
    open = [[0, s]];
  let it = 0;
  while (open.length && it++ < 1600) {
    let m = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
    const c = open.splice(m, 1)[0][1];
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
      if (o && !breakable(o) && n != t) continue;
      const g = cost.get(c) + 1 + (o ? 14 + (o.planks || 0) * 8 : 0);
      if (!cost.has(n) || g < cost.get(n)) {
        cost.set(n, g);
        from.set(n, c);
        open.push([g + Math.abs(x - (t % G)) + Math.abs(z - ((t / G) | 0)), n]);
      }
    }
  }
  if (!from.has(t)) return [];
  const out = [];
  for (let c = t; c != s; c = from.get(c)) out.unshift([(c % G) - N, ((c / G) | 0) - N]);
  return out;
}
function sees(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz);
  for (let t = 0.5; t < d; t += 0.4) {
    const x = a.x + (dx * t) / d,
      z = a.z + (dz * t) / d;
    const o = grid[cell(z) * G + cell(x)];
    if (o && !o.sight && !o.glass) return false;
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
