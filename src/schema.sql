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

-- acessos: uma linha por aparelho e por dia (who é um número sorteado, sem ligação com o ranking)
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL,      -- AAAA-MM-DD, horário de Brasília
  who TEXT NOT NULL,
  os TEXT NOT NULL,       -- android, iphone ou pc
  app INTEGER NOT NULL,   -- 1 = abriu pelo ícone instalado
  origin TEXT NOT NULL,   -- tiktok, instagram, site de onde veio... ou vazio
  opens INTEGER NOT NULL,
  plays INTEGER NOT NULL,
  minutes REAL NOT NULL,
  best INTEGER NOT NULL,  -- maior dia alcançado
  PRIMARY KEY (day, who)
);
CREATE INDEX IF NOT EXISTS visits_who ON visits (who, day);
