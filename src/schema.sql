-- ranking mundial (banco D1 ultimo-quarteirao-ranking)
CREATE TABLE IF NOT EXISTS ranking (
  player TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  days INTEGER NOT NULL,
  kills INTEGER NOT NULL,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ranking_top ON ranking (days DESC, kills DESC);
