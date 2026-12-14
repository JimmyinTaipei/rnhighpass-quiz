-- database/d1-notes/migrations/0003_highlights.sql
CREATE TABLE highlights (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL,
  slug         TEXT NOT NULL,
  section_id   TEXT NOT NULL,
  color        TEXT NOT NULL CHECK (color IN ('cream','mint','mist','blush')),
  quote        TEXT NOT NULL,
  prefix       TEXT NOT NULL,
  suffix       TEXT NOT NULL,
  start_offset INTEGER NOT NULL,
  end_offset   INTEGER NOT NULL,
  content_hash TEXT NOT NULL,
  body_bytes   INTEGER NOT NULL, -- 本筆結構 UTF-8 位元組（約 400–600 bytes），納入 1 MiB 共用額度
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
CREATE INDEX highlights_user_slug ON highlights(user_id, slug);
CREATE INDEX highlights_user_updated ON highlights(user_id, updated_at DESC);

-- 共用既有 note_usage.bytes（維持 1 MiB 總上限，不增加容量）
CREATE TRIGGER highlights_added AFTER INSERT ON highlights BEGIN
  INSERT INTO note_usage(user_id, bytes, count, updated_at)
    VALUES (NEW.user_id, NEW.body_bytes, 1, NEW.updated_at)
    ON CONFLICT(user_id) DO UPDATE SET bytes = bytes + NEW.body_bytes,
      count = count + 1, updated_at = NEW.updated_at WHERE user_id = NEW.user_id;
END;
CREATE TRIGGER highlights_changed AFTER UPDATE OF body_bytes ON highlights BEGIN
  UPDATE note_usage SET bytes = bytes - OLD.body_bytes + NEW.body_bytes,
    updated_at = NEW.updated_at WHERE user_id = NEW.user_id;
END;
CREATE TRIGGER highlights_removed AFTER DELETE ON highlights BEGIN
  UPDATE note_usage SET bytes = bytes - OLD.body_bytes, count = count - 1,
    updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE user_id = OLD.user_id;
END;
