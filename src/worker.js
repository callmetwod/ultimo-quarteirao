// Ranking mundial do Último Quarteirão. Só existe /api/ranking; o resto é o site estático.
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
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
