'use strict';
// Painel de acessos: só abre com a chave, que vem depois do # no link (o que vem depois do # não vai pro servidor).

const $ = (id) => document.getElementById(id);
const KEY = 'uq_dono'; // quem tem a chave não entra na conta de acessos (ver visits.js)
const key = location.hash.slice(1) || localStorage.getItem(KEY) || '';

const el = (tag, text, parent) => {
  const e = document.createElement(tag);
  e.textContent = text;
  parent?.append(e);
  return e;
};
const shortDay = (d) => d.slice(8) + '/' + d.slice(5, 7);
function bars(id, list) {
  const top = Math.max(1, ...list.map(([, n]) => n));
  $(id).replaceChildren(
    ...list.map(([name, n]) => {
      const row = document.createElement('div');
      row.className = 'row';
      el('span', name, row);
      el('i', '', row).style.width = (n / top) * 100 + '%';
      el('span', n, row);
      return row;
    }),
  );
  if (!list.length) $(id).textContent = 'Nada ainda.';
}
function table(id, head, rows) {
  $(id).replaceChildren();
  const tr = el('tr', '', $(id));
  head.forEach((h) => el('th', h, tr));
  for (const r of rows) {
    const line = el('tr', '', $(id));
    r.forEach((v) => el('td', v, line));
  }
}
/* os últimos n dias, contando os que não tiveram ninguém */
function lastDays(today, n) {
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.parse(today + 'T12:00Z') - i * 864e5).toISOString().slice(0, 10),
  );
}
function show({ today, days, os, origins, errors }) {
  const of = Object.fromEntries(days.map((d) => [d.day, d])),
    now = of[today] || { people: 0, fresh: 0, plays: 0, minutes: 0, players: 0 };
  const cards = [
    ['Pessoas hoje', now.people],
    ['Novas hoje', now.fresh],
    ['Partidas hoje', now.plays],
    ['Minutos por jogador', now.players ? Math.round(now.minutes / now.players) : 0],
  ];
  $('cards').replaceChildren(
    ...cards.map(([name, n]) => {
      const c = document.createElement('div');
      el('b', n, c);
      el('small', name, c);
      return c;
    }),
  );
  bars(
    'bars',
    lastDays(today, 14).map((d) => [shortDay(d), of[d]?.people || 0]),
  );
  table(
    'days',
    ['Dia', 'Pessoas', 'Novas', 'Jogaram', 'Partidas', 'Minutos', 'Maior dia', 'Instalado'],
    days.map((d) => [
      shortDay(d.day),
      d.people,
      d.fresh,
      d.players,
      d.plays,
      d.minutes,
      d.best || '-',
      d.app,
    ]),
  );
  bars(
    'origins',
    origins.map((o) => [o.name || 'direto', o.people]),
  );
  bars(
    'os',
    os.map((o) => [{ android: 'Android', iphone: 'iPhone', pc: 'Computador' }[o.name], o.people]),
  );
  table(
    'errors',
    ['Erro', 'Vezes'],
    errors.map((e) => [e.msg + ' (' + e.version + ')', e.times]),
  );
  if (!errors.length) $('errors').textContent = 'Nenhum erro.';
  $('status').textContent = 'Atualizado agora. Recarregue pra ver de novo.';
  document.querySelector('main').hidden = false;
}
(async () => {
  try {
    const res = await fetch('/api/painel', { headers: { 'X-Chave': key } });
    if (res.status == 403)
      return ($('status').textContent = 'Este painel precisa do link com a chave.');
    if (!res.ok) throw new Error(res.status);
    localStorage.setItem(KEY, key);
    show(await res.json());
  } catch (e) {
    $('status').textContent = 'Não carregou. Tente de novo daqui a pouco.';
  }
})();
