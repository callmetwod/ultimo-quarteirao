'use strict';
// Memória do bairro: o personagem lembra mais ou menos, e só fica exato depois de passar lá

const placeName = (i) =>
  i === P.base
    ? 'Base'
    : HOUSES[i].tag || HOUSES[i].name || (i == 0 ? 'Abrigo' : i == 3 ? 'Galpão' : '');
/* como ele lembra cada casa: um pouco fora do lugar e com outro tamanho */
function vague(i) {
  const h = HOUSES[i];
  return {
    x: (h.x0 + h.x1) / 2 + (speck(i, 1, 2) - 0.5) * 7,
    z: (h.z0 + h.z1) / 2 + (speck(i, 3, 4) - 0.5) * 7,
    w: (h.x1 - h.x0) * (0.75 + speck(i, 5, 6) * 0.5),
    d: (h.z1 - h.z0) * (0.75 + speck(i, 7, 8) * 0.5),
  };
}
const knows = (key) => P.seen.includes(key);
/* ruas em trechos: [chave, x1, z1, x2, z2] */
const STREETS = [];
for (let a = -48, i = 0; a < 48; a += 12, i++) {
  STREETS.push(['v' + i, 0, a, 0, a + 12]);
  STREETS.push(['h' + i, a, 2, a + 12, 2]);
  STREETS.push(['s' + i, a, SOUTH, a + 12, SOUTH]);
}
let memT = 0;
function memoryTick(dt) {
  if ((memT -= dt) > 0) return;
  memT = 0.4;
  HOUSES.forEach((h, i) => {
    if (knows('c' + i)) return;
    const dx = Math.max(h.x0 - P.x, 0, P.x - h.x1),
      dz = Math.max(h.z0 - P.z, 0, P.z - h.z1);
    if (Math.hypot(dx, dz) > 8) return;
    P.seen.push('c' + i);
    if (HOUSES[i].name) say('Agora lembrei direito: ' + HOUSES[i].name);
  });
  for (const [key, x1, z1, x2, z2] of STREETS)
    if (!knows(key) && Math.hypot(P.x - clamp(P.x, x1, x2), P.z - clamp(P.z, z1, z2)) < 6)
      P.seen.push(key);
}

function drawMap() {
  const c = $('map'),
    g = c.getContext('2d'),
    half = Math.min(N, 96), // recorte de ~190 m em volta de você
    k = c.width / (2 * half),
    px = (v) => (v + half) * k;
  g.setLineDash([]);
  g.fillStyle = '#d9cfb2';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#8fa0b533'; // linhas de caderno
  g.lineWidth = 1;
  for (let y = 14; y < c.height; y += 14) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(c.width, y);
    g.stroke();
  }
  // o mapa acompanha o personagem, parando nas bordas
  const room = N - half,
    ox = clamp(P.x, -room, room) * k,
    oz = clamp(P.z, -room, room) * k;
  g.save();
  g.translate(-ox, -oz);
  for (const [key, x1, z1, x2, z2] of STREETS) {
    const seen = knows(key),
      j = seen ? 0 : (speck(x1, z1, 3) - 0.5) * 4;
    g.strokeStyle = seen ? '#6d675c' : '#8d846f88';
    g.lineWidth = seen ? 4 * k : 1.5;
    g.setLineDash(seen ? [] : [5, 4]);
    g.beginPath();
    g.moveTo(px(x1), px(z1));
    g.quadraticCurveTo(px((x1 + x2) / 2 + j), px((z1 + z2) / 2 - j), px(x2), px(z2));
    g.stroke();
  }
  g.font = '600 11px system-ui';
  g.textAlign = 'center';
  const taken = []; // nomes já escritos, pra um não passar por cima do outro
  HOUSES.forEach((h, i) => {
    const seen = knows('c' + i) || i === P.base,
      v = vague(i),
      r = seen ? [h.x0, h.z0, h.x1 - h.x0, h.z1 - h.z0] : [v.x - v.w / 2, v.z - v.d / 2, v.w, v.d];
    g.setLineDash(seen ? [] : [3, 3]);
    g.lineWidth = 1.2;
    g.fillStyle = i === P.base ? '#b98a2e' : seen ? '#5b5348' : '#8d846f22';
    g.strokeStyle = seen ? '#2f2a23' : '#7d745f';
    g.fillRect(px(r[0]), px(r[1]), r[2] * k, r[3] * k);
    g.strokeRect(px(r[0]), px(r[1]), r[2] * k, r[3] * k);
    const name = placeName(i);
    if (!name) return;
    g.fillStyle = seen ? '#fffaf0' : '#6a624f';
    const label = name + (seen ? '' : '?'),
      edge = g.measureText(label).width / 2 + 3;
    const at = px(r[0] + r[2] / 2);
    if (at < ox || at > ox + c.width) return; // lugar fora do recorte
    const tx = clamp(at, ox + edge, ox + c.width - edge);
    let ty = px(r[1] + r[3] / 2) + 4;
    for (
      let i = 0;
      i < 4 && taken.some(([x, y, w]) => Math.abs(tx - x) < edge + w && Math.abs(ty - y) < 11);
      i++
    )
      ty += 11;
    taken.push([tx, ty, edge]);
    g.fillText(label, tx, ty);
  });
  g.setLineDash([]);
  g.fillStyle = g.strokeStyle = '#c0392b';
  // caixa do exército: um X, até você esvaziar
  g.lineWidth = 2.5;
  for (const b of crateMarks()) {
    const x = px(b.x),
      z = px(b.z);
    g.beginPath();
    g.moveTo(x - 5, z - 5);
    g.lineTo(x + 5, z + 5);
    g.moveTo(x + 5, z - 5);
    g.lineTo(x - 5, z + 5);
    g.stroke();
    g.fillText('Caixa', x, z - 8);
  }
  g.save();
  g.translate(px(P.x), px(P.z));
  g.rotate(-P.yaw);
  g.beginPath();
  g.moveTo(0, 9);
  g.lineTo(6, -6);
  g.lineTo(-6, -6);
  g.fill();
  g.restore();
  g.restore();
}
