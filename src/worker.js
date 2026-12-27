// Ranking mundial (/api/ranking), aviso de erro (/api/erro) e contador de acessos (/api/visita, lido em
// /api/painel) do Último Quarteirão. O resto é o site estático.
// É um placar de brincadeira: o número vem do aparelho do jogador, então dá pra trapacear.

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

const TOP = 'SELECT name, days, kills, player FROM ranking ORDER BY days DESC, kills DESC LIMIT 20';

/* só letras, números e pontuação simples, com 16 no máximo */
export const cleanName = (v) =>
  String(v || '')
    .replace(/[^\p{L}\p{N} ._-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);

const int = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : null);

async function list(env, player) {
  const { results } = await env.DB.prepare(TOP).all();
  // o id do aparelho não sai do servidor: só diz qual linha é a sua
  return results.map(({ player: p, ...r }) => ({ ...r, you: p === player }));
}

/* erro repetido só aumenta a conta. Com 300 erros diferentes guardados, para de aceitar novos */
async function saveError(request, env) {
  if (request.method !== 'POST') return json({ error: 'método' }, 405);
  const text = await request.text();
  if (text.length > 2000) return json({ error: 'grande demais' }, 413);
  let body;
  try {
    body = JSON.parse(text);
  } catch (e) {
    return json({ error: 'json' }, 400);
  }
  const clip = (v, max) => String(v || '').slice(0, max),
    version = clip(body?.version, 20),
    msg = clip(body?.msg, 200);
  if (!version || !msg) return json({ error: 'dados' }, 400);
  await env.DB.prepare(
    `INSERT INTO errors (version, msg, at, browser)
     SELECT ?1, ?2, ?3, ?4
     WHERE (SELECT COUNT(*) FROM errors) < 300
        OR EXISTS (SELECT 1 FROM errors WHERE version = ?1 AND msg = ?2)
     ON CONFLICT(version, msg) DO UPDATE SET times = times + 1, last = datetime('now')`,
  )
    .bind(version, msg, clip(body.at, 600), clip(request.headers.get('User-Agent'), 200))
    .run();
  return json({ ok: true });
}

/* ---------- acessos ---------- */
// O dia vira à meia-noite de Brasília
const today = () => new Date().toLocaleDateString('sv', { timeZone: 'America/Sao_Paulo' });
const amount = (v, max) => (Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0);

async function readBody(request, max) {
  const text = await request.text();
  if (text.length > max) return null;
  try {
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}
/* uma linha por aparelho e por dia; o que chega vai somando */
async function saveVisit(request, env) {
  if (request.method !== 'POST') return json({ error: 'método' }, 405);
  const b = await readBody(request, 400);
  if (!b || !/^[a-z0-9]{12,30}$/.test(b.who)) return json({ error: 'dados' }, 400);
  const os = ['android', 'iphone', 'pc'].includes(b.os) ? b.os : 'pc',
    origin = String(b.from || '')
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, '')
      .slice(0, 30);
  await env.DB.prepare(
    `INSERT INTO visits (day, who, os, app, origin, opens, plays, minutes, best)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
     ON CONFLICT(day, who) DO UPDATE SET
       app = MAX(app, ?4),
       origin = CASE WHEN origin = '' THEN ?5 ELSE origin END,
       opens = opens + ?6, plays = plays + ?7, minutes = minutes + ?8, best = MAX(best, ?9)`,
  )
    .bind(
      today(),
      b.who,
      os,
      b.app ? 1 : 0,
      origin,
      b.opens === 1 ? 1 : 0,
      b.plays === 1 ? 1 : 0,
      amount(b.minutes, 600),
      Math.floor(amount(b.best, 999)),
    )
    .run();
  return json({ ok: true });
}

// SHA-256 da chave do painel. A chave em si não fica no código
const PANEL_HASH = '8825f95d89972aa21b00270b6a465f91905490efaca598bbc2659fcaf292c807';
async function panel(request, env) {
  const key = new TextEncoder().encode(request.headers.get('X-Chave') || ''),
    hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', key))]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('');
  if (hash !== PANEL_HASH) return json({ error: 'chave' }, 403);
  const all = async (sql) => (await env.DB.prepare(sql).all()).results;
  const recent = "day > date('now', '-3 hours', '-30 days')";
  const [days, os, origins, errors] = await Promise.all([
    all(
      `SELECT v.day, COUNT(*) people, SUM(f.first = v.day) fresh, SUM(app) app, SUM(plays > 0) players,
              SUM(plays) plays, ROUND(SUM(minutes)) minutes, MAX(best) best
       FROM visits v JOIN (SELECT who, MIN(day) first FROM visits GROUP BY who) f USING (who)
       WHERE ${recent} GROUP BY v.day ORDER BY v.day DESC`,
    ),
    all(
      `SELECT os name, COUNT(DISTINCT who) people FROM visits WHERE ${recent} GROUP BY os ORDER BY 2 DESC`,
    ),
    all(
      `SELECT origin name, COUNT(DISTINCT who) people FROM visits WHERE ${recent}
       GROUP BY origin ORDER BY 2 DESC LIMIT 12`,
    ),
    all('SELECT version, msg, times, last FROM errors ORDER BY last DESC LIMIT 20'),
  ]);
  return json({ today: today(), days, os, origins, errors });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/erro') return saveError(request, env);
    if (url.pathname === '/api/visita') return saveVisit(request, env);
    if (url.pathname === '/api/painel') return panel(request, env);
    if (url.pathname !== '/api/ranking') return env.ASSETS.fetch(request);
    if (request.method === 'GET') return json(await list(env, url.searchParams.get('p')));
    if (request.method !== 'POST') return json({ error: 'método' }, 405);

    const text = await request.text();
    if (text.length > 300) return json({ error: 'grande demais' }, 413);
    let body;
    try {
      body = JSON.parse(text);
    } catch (e) {
      return json({ error: 'json' }, 400);
    }
    const player = /^[a-z0-9-]{8,40}$/.test(body?.player) ? body.player : null,
      name = cleanName(body?.name),
      days = int(body?.days, 1, 999),
      kills = int(body?.kills, 0, 99999);
    if (!player || !name || days === null || kills === null) return json({ error: 'dados' }, 400);

    // uma linha por aparelho, sempre com a melhor partida
    await env.DB.prepare(
      `INSERT INTO ranking (player, name, days, kills) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(player) DO UPDATE SET
         name = ?2,
         days = CASE WHEN ?3 > days OR (?3 = days AND ?4 > kills) THEN ?3 ELSE days END,
         kills = CASE WHEN ?3 > days OR (?3 = days AND ?4 > kills) THEN ?4 ELSE kills END,
         at = datetime('now')`,
    )
      .bind(player, name, days, kills)
      .run();
    return json(await list(env, player));
  },
};
