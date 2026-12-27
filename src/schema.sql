-- ranking mundial (bancos D1 ultimo-quarteirao-ranking e ultimo-quarteirao-ranking-dev)
CREATE TABLE IF NOT EXISTS ranking (
  player TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  days INTEGER NOT NULL,
  kills INTEGER NOT NULL,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ranking_top ON ranking (days DESC, kills DESC);

-- erros que aconteceram no aparelho de quem joga, um por versão e mensagem
CREATE TABLE IF NOT EXISTS errors (
  version TEXT NOT NULL,
  msg TEXT NOT NULL,
  at TEXT NOT NULL,       -- ponto do código
  browser TEXT NOT NULL,
  times INTEGER NOT NULL DEFAULT 1,
  first TEXT NOT NULL DEFAULT (datetime('now')),
  last TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (version, msg)
);
