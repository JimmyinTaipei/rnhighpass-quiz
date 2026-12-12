CREATE TABLE notes (
  id           TEXT PRIMARY KEY,          -- crypto.randomUUID()
  user_id      TEXT NOT NULL,             -- Supabase auth user id
  target_type  TEXT NOT NULL CHECK (target_type IN ('question','kb','table','free')),
  target_id    TEXT NOT NULL,             -- question 用題目 id；free 用 ''
  subject      TEXT,                      -- 題目所屬科目代碼（收藏本篩選用，寫入時由伺服器從靜態資料查，不信任前端）
  body_gz      BLOB NOT NULL,             -- 內文（第五節格式）gzip 後
  body_bytes   INTEGER NOT NULL,          -- 壓縮後大小，算額度用
  ai_generated INTEGER NOT NULL DEFAULT 0,-- U2 用，第一版一律 0
  created_at   INTEGER NOT NULL,          -- epoch ms
  updated_at   INTEGER NOT NULL
);
CREATE INDEX notes_user_target  ON notes(user_id, target_type, target_id);
CREATE INDEX notes_user_updated ON notes(user_id, updated_at DESC);

CREATE TABLE note_usage (
  user_id TEXT PRIMARY KEY,
  bytes   INTEGER NOT NULL DEFAULT 0,     -- 壓縮後合計
  count   INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE note_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT INTO note_settings VALUES ('quota_bytes','1048576'), ('note_max_bytes','8192');

CREATE TABLE note_quota_overrides (user_id TEXT PRIMARY KEY, quota_bytes INTEGER NOT NULL);

-- 在同一個 batch 交易內依實際異動的列更新用量，並行修改不會重複扣舊大小
CREATE TRIGGER notes_added AFTER INSERT ON notes BEGIN
  INSERT INTO note_usage(user_id, bytes, count, updated_at)
    VALUES (NEW.user_id, NEW.body_bytes, 1, NEW.updated_at)
    ON CONFLICT(user_id) DO UPDATE SET bytes = bytes + NEW.body_bytes,
      count = count + 1, updated_at = NEW.updated_at WHERE user_id = NEW.user_id;
END;
CREATE TRIGGER notes_changed AFTER UPDATE OF body_bytes ON notes BEGIN
  UPDATE note_usage SET bytes = bytes - OLD.body_bytes + NEW.body_bytes,
    updated_at = NEW.updated_at WHERE user_id = NEW.user_id;
END;
CREATE TRIGGER notes_removed AFTER DELETE ON notes BEGIN
  UPDATE note_usage SET bytes = bytes - OLD.body_bytes, count = count - 1,
    updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE user_id = OLD.user_id;
END;
