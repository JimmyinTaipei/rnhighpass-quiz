CREATE TABLE ai_prefs (
  user_id TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('fast','careful')),
  budget INTEGER NOT NULL CHECK (budget > 0),
  updated_at INTEGER NOT NULL
);

CREATE TABLE ai_usage (
  user_id TEXT NOT NULL,
  month TEXT NOT NULL,
  fast INTEGER NOT NULL DEFAULT 0,
  careful INTEGER NOT NULL DEFAULT 0,
  micro INTEGER NOT NULL DEFAULT 0,
  notified INTEGER NOT NULL DEFAULT 0,
  -- 最近成功的隨機識別碼，用來排除重送，不含問答內容
  receipts TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, month)
);
