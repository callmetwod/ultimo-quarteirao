'use strict';
// Bússola no topo e miniaturas dos itens

const compass = $('compass').getContext('2d');
let compassKey = '';
function hudTick() {
  // ângulo olhando pra frente: norte é -z, leste é +x
  const bearing = (dx, dz) => Math.atan2(dx, -dz),
    crates = crateMarks(),
    look = bearing(Math.sin(camYaw), Math.cos(camYaw)),
    key =
      look.toFixed(2) +
      '|' +
      (P.x | 0) +
      '|' +
      (P.z | 0) +
      '|' +
      P.base +
      '|' +
      P.seen.length +
      '|' +
      crates.length;
  if (key == compassKey) return;
  compassKey = key;
  const W = 440,
    g = compass,
    at = (a) => W / 2 + Math.atan2(Math.sin(a - look), Math.cos(a - look)) * 150;
  g.clearRect(0, 0, W, 60);
  g.textAlign = 'center';
  g.shadowColor = '#000';
  g.shadowBlur = 4;
  for (let i = 0; i < 24; i++) {
    const x = at((i * Math.PI) / 12),
      main = i % 6 == 0;
    g.globalAlpha = clamp(1.3 - Math.abs(x - W / 2) / 170, 0, 1);
    g.fillStyle = '#e8e4da';
    if (main) {
      g.font = '600 22px system-ui, sans-serif';
      g.fillText(['N', 'L', 'S', 'O'][i / 6], x, 24);
    } else g.fillRect(x - 1, 10, 2, i % 3 ? 7 : 13);
  }
  g.globalAlpha = 1;
  // lugar que ainda não revi aparece onde eu acho que fica, sem distância
  const marks = HOUSES.map((h, i) => {
    const seen = knows('c' + i) || i === P.base,
      v = vague(i);
    return {
      name: placeName(i),
      seen,
      x: seen ? (h.x0 + h.x1) / 2 : v.x,
      z: seen ? (h.z0 + h.z1) / 2 : v.z,
    };
  }).filter((m) => m.name);
  for (const b of crates) marks.push({ name: 'Caixa', seen: true, crate: true, x: b.x, z: b.z });
  let best = null;
  for (const m of marks) {
    const x = at(bearing(m.x - P.x, m.z - P.z));
    if (x < 30 || x > W - 30) continue;
    g.fillStyle = m.crate
      ? '#ff5a45'
      : m.name == 'Base'
        ? '#8fd08a'
        : m.seen
          ? '#d9b46a'
          : '#8a867c';
    g.beginPath();
    g.moveTo(x, 30);
    g.lineTo(x + 6, 36);
    g.lineTo(x, 42);
    g.lineTo(x - 6, 36);
    g.fill();
    const off = Math.abs(x - W / 2);
    if (off < 70 && (!best || off < best.off)) best = { m, x, off };
  }
  if (best) {
    g.font = '17px system-ui, sans-serif';
    g.fillStyle = '#e8e4da';
    const d = Math.round(Math.hypot(best.m.x - P.x, best.m.z - P.z));
    g.fillText(best.m.seen ? best.m.name + ' · ' + d + ' m' : best.m.name + '?', best.x, 58);
  }
  g.fillStyle = '#c9a45c';
  g.fillRect(W / 2 - 1, 0, 2, 8);
}

/* miniatura 3D de cada item, desenhada uma vez só. Usa o mesmo WebGL do jogo: um segundo
   contexto pode ser derrubado pelo celular e deixar os ícones em branco */
const thumbs = {};
let studio = null;
const SHOT = 192;
function makeStudio() {
  const s = new THREE.Scene(),
    light = new THREE.DirectionalLight(0xfff0d8, 0.9),
    big = document.createElement('canvas'),
    small = document.createElement('canvas');
  light.position.set(2, 4, 3);
  s.add(new THREE.HemisphereLight(0xffffff, 0x555555, 0.9), light);
  big.width = big.height = SHOT;
  small.width = small.height = SHOT / 2;
  return {
    s,
    c: new THREE.PerspectiveCamera(30, 1, 0.01, 20),
    rt: new THREE.WebGLRenderTarget(SHOT, SHOT),
    px: new Uint8Array(SHOT * SHOT * 4),
    big,
    small,
  };
}
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  studio = studio || makeStudio();
  const { s, c, rt, px, big, small } = studio,
    m = itemMesh(id);
  s.add(m);
  const b = new THREE.Box3().setFromObject(m),
    mid = b.getCenter(new THREE.Vector3()),
    far = b.getSize(new THREE.Vector3()).length() * 1.85;
  // roupa dobrada no chão se vê de cima; o resto, de frente e um pouco do alto
  if (['jaqueta', 'moletom', 'jeans', 'cargo', 'luvas'].includes(id))
    c.position.set(mid.x, mid.y + far, mid.z + far * 0.25);
  else c.position.set(mid.x + far * 0.45, mid.y + far * 0.6, mid.z + far * 0.66);
  c.lookAt(mid);
  const color = R.getClearColor(new THREE.Color()),
    alpha = R.getClearAlpha();
  R.setRenderTarget(rt);
  R.setClearColor(0x000000, 0);
  R.clear();
  R.render(s, c);
  R.readRenderTargetPixels(rt, 0, 0, SHOT, SHOT, px);
  R.setRenderTarget(null);
  R.setClearColor(color, alpha);
  s.remove(m);
  freeGeo(m);
  // o WebGL entrega de ponta-cabeça
  const g = big.getContext('2d'),
    img = g.createImageData(SHOT, SHOT),
    row = SHOT * 4;
  let drawn = false;
  for (let y = 0; y < SHOT; y++)
    img.data.set(px.subarray((SHOT - 1 - y) * row, (SHOT - y) * row), y * row);
  for (let i = 3; i < px.length && !drawn; i += 4) drawn = px[i] > 0;
  g.putImageData(img, 0, 0);
  const out = small.getContext('2d');
  out.clearRect(0, 0, SHOT / 2, SHOT / 2);
  out.drawImage(big, 0, 0, SHOT / 2, SHOT / 2);
  const url = small.toDataURL();
  // em branco (contexto perdido) não fica guardado: tenta de novo na próxima
  if (drawn) thumbs[id] = url;
  return url;
}
