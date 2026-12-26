'use strict';
// Mundo em blocos: só o que está perto do personagem é desenhado e testado na colisão.
// Detalhes e medições em docs/OTIMIZACAO.md

const CHUNK = 32; // lado do bloco de desenho, em metros
const BUCKET = 8; // lado da célula de colisão, em metros
const DETAIL = 24; // mato, pedrinha e lixo só aparecem até esta distância
const chunkKey = (x, z) => Math.floor(x / CHUNK) + ':' + Math.floor(z / CHUNK);

let chunks = new Map(), // chave -> { group, small, box }
  loose = [], // móveis e itens no chão: ligados e desligados um a um
  cullAt = null;

function chunkFor(key) {
  let c = chunks.get(key);
  if (!c) {
    c = { group: new THREE.Group(), small: new THREE.Group(), box: new THREE.Box3() };
    c.group.userData.chunk = true;
    chunks.set(key, c);
    S.add(c.group);
  }
  return c;
}

/* depois de montar o mapa: move o cenário parado para o bloco onde ele está.
   Fica de fora o que o jogo remove da cena depois (móveis, itens), o que é
   animado pela câmera (céu) e o que é maior que um bloco (chão, ruas) */
function chunkify() {
  // quem anda ou é removido da cena depois
  const keep = new Set([
    ...[conts, builds].flatMap((list) => list.map((o) => o.g)),
    ...[survivors, zombies].flatMap((list) => list.map((q) => q.m.g)),
    ...[drops, traps].flatMap((list) => list.map((o) => o.m)),
  ]);
  const box = new THREE.Box3(),
    size = new THREE.Vector3(),
    mid = new THREE.Vector3();
  S.updateMatrixWorld(true);
  for (const o of [...S.children]) {
    if (keep.has(o) || o.isLight || o.isInstancedMesh || o.userData.global || o.userData.chunk)
      continue;
    if (!o.isMesh && !o.isGroup) continue;
    box.setFromObject(o);
    if (box.isEmpty()) continue;
    box.getSize(size);
    if (Math.max(size.x, size.z) > CHUNK) continue;
    box.getCenter(mid);
    const c = chunkFor(chunkKey(mid.x, mid.z));
    c.group.add(o);
    c.box.union(box);
  }
  cullAt = null;
}

function showBlock(group, on) {
  if (on && !group.parent) S.add(group);
  else if (!on && group.parent) S.remove(group);
}

/* liga e desliga blocos conforme a distância. A neblina esconde a troca */
function cullTick() {
  if (cullAt && Math.hypot(P.x - cullAt.x, P.z - cullAt.z) < 2) return;
  cullAt = { x: P.x, z: P.z };
  const far = S.fog.far + 8; // folga da câmera, que fica atrás do personagem
  for (const c of chunks.values()) {
    const dx = Math.max(c.box.min.x - P.x, 0, P.x - c.box.max.x),
      dz = Math.max(c.box.min.z - P.z, 0, P.z - c.box.max.z),
      d = Math.hypot(dx, dz);
    showBlock(c.group, d < far);
    showBlock(c.small, opts.grass && d < DETAIL);
  }
  for (const o of loose) {
    const g = o.g || o.m;
    g.visible = Math.hypot(g.position.x - P.x, g.position.z - P.z) < far;
  }
}

/* móveis e itens mudam durante o jogo: a lista é refeita de tempos em tempos */
let looseT = 0;
function chunksTick(dt) {
  if ((looseT -= dt) <= 0) {
    looseT = 0.5;
    loose = conts.concat(drops);
    cullAt = null;
  }
  cullTick();
}

function chunksReset() {
  chunks = new Map();
  loose = [];
  looseT = 0;
  cullAt = null;
  solidMap = null;
}

/* colisão: em vez de testar todos os sólidos do mapa, só os da célula em volta */
let solidMap = null,
  solidList = null,
  solidCount = 0;
function buildSolidMap() {
  solidMap = new Map();
  solidList = solids;
  solidCount = solids.length;
  for (const s of solids)
    // margem de 1 m: quem consulta só precisa olhar a própria célula
    for (let i = Math.floor((s.x - s.hw - 1) / BUCKET); i <= (s.x + s.hw + 1) / BUCKET; i++)
      for (let j = Math.floor((s.z - s.hd - 1) / BUCKET); j <= (s.z + s.hd + 1) / BUCKET; j++) {
        const k = i * 4096 + j;
        if (!solidMap.has(k)) solidMap.set(k, []);
        solidMap.get(k).push(s);
      }
}
const NONE = [];
function solidsNear(x, z) {
  if (!solidMap || solidList !== solids || solidCount !== solids.length) buildSolidMap();
  return solidMap.get(Math.floor(x / BUCKET) * 4096 + Math.floor(z / BUCKET)) || NONE;
}
/* chamado quando algo muda de lugar sem entrar nem sair da lista (móvel arrastado) */
const solidsMoved = () => (solidMap = null);
