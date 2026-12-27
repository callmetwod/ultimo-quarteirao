'use strict';
// Recordes com nome: os do aparelho e o ranking mundial (src/worker.js).

const NAME_KEY = 'uq_name',
  RECORDS_KEY = 'uq_records';
const playerName = () => {
  try {
    return localStorage.getItem(NAME_KEY) || '';
  } catch (e) {
    return '';
  }
};
function setName(v) {
  try {
    localStorage.setItem(NAME_KEY, cleanName(v).slice(0, 16));
  } catch (e) {}
}
function records() {
  try {
    return JSON.parse(localStorage.getItem(RECORDS_KEY)) || [];
  } catch (e) {
    return [];
  }
}
/* mais dias primeiro; no empate, quem derrubou mais */
function addRecord(days, kills) {
  if (TESTING) return 0;
  const entry = {
      name: playerName() || 'Sem nome',
      days,
      kills,
      at: new Date().toLocaleDateString('pt-BR'),
    },
    list = [...records(), entry].sort((a, b) => b.days - a.days || b.kills - a.kills).slice(0, 10);
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(list));
  } catch (e) {}
  sendBest().catch(() => {});
  return list.indexOf(entry) + 1; // 0 = ficou fora dos dez
}
/* ---------- ranking mundial ---------- */
function playerId() {
  try {
    let id = localStorage.getItem('uq_id');
    if (!id) {
      id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem('uq_id', id);
    }
    return id;
  } catch (e) {
    return null;
  }
}
async function world(entry) {
  const id = playerId();
  const res = await fetch('api/ranking' + (entry ? '' : '?p=' + id), {
    method: entry ? 'POST' : 'GET',
    body: entry && JSON.stringify({ player: id, ...entry }),
    signal: AbortSignal.timeout?.(6000),
  });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}
/* manda a melhor partida do aparelho (também recupera quem morreu sem internet) */
function sendBest() {
  const best = records()[0];
  if (!best || !playerName()) return world();
  return world({ name: playerName(), days: best.days, kills: best.kills });
}
const row = (text, mine) => {
  const li = document.createElement('li');
  li.textContent = text;
  if (mine) li.className = 'you';
  return li;
};
const line = (r) =>
  r.name +
  ' · ' +
  r.days +
  (r.days == 1 ? ' dia · ' : ' dias · ') +
  r.kills +
  (r.kills == 1 ? ' zumbi' : ' zumbis');
async function showWorld() {
  const el = $('worldList');
  el.replaceChildren(row('Carregando…'));
  try {
    const list = await sendBest();
    el.replaceChildren(
      ...(list.length ? list.map((r) => row(line(r), r.you)) : [row('Ninguém ainda.')]),
    );
  } catch (e) {
    el.replaceChildren(row('Sem conexão com o ranking.'));
  }
}
function showRecords() {
  showWorld();
  $('playerName').value = playerName();
  const list = records();
  $('recList').replaceChildren(
    ...(list.length
      ? list.map((r) => row(line(r) + ' · ' + r.at))
      : [row('Ninguém ainda. Sobreviva.')]),
  );
  menuView('vRec');
}
$('recBtn').onclick = showRecords;
$('playerName').oninput = () => setName($('playerName').value);

/* primeira vez no aparelho: como te chamam? */
function askName() {
  if (playerName() || TESTING) return;
  $('hello').hidden = false;
  $('helloForm').onsubmit = (e) => {
    e.preventDefault();
    const v = cleanName($('helloName').value);
    if (!v) return $('helloName').focus();
    setName(v);
    $('hello').hidden = true;
  };
}
const cleanName = (v) => v.replace(/[^\p{L}\p{N} ._-]/gu, '').trim();
