-- ranking mundial (bancos D1 ultimo-quarteirao-ranking e ultimo-quarteirao-ranking-dev)
CREATE TABLE IF NOT EXISTS ranking (
  player TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  days INTEGER NOT NULL,
  kills INTEGER NOT NULL,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ranking_top ON ranking (days DESC, kills DESC);
