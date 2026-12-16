ALTER TABLE comments ADD COLUMN kind TEXT NOT NULL DEFAULT 'question' CHECK (kind IN ('question','supplement','erratum'));
ALTER TABLE comments ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0,1));
ALTER TABLE comments ADD COLUMN reply_seen_at INTEGER;
CREATE INDEX comments_reply_unread ON comments(user_id, reply_at);

CREATE TABLE comment_votes (
  comment_id TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (comment_id, user_id)
);
CREATE INDEX comment_votes_user ON comment_votes(user_id);

CREATE TABLE comment_flags (
  comment_id TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  -- 維持公開時清空原因，只保留去重鍵，避免同一人重複檢舉
  reason TEXT CHECK (reason IN ('incorrect','inappropriate','other')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (comment_id, user_id)
);
CREATE INDEX comment_flags_user ON comment_flags(user_id, created_at);
CREATE INDEX comment_flags_open ON comment_flags(comment_id, reason) WHERE reason IS NOT NULL;

-- 每人只存最近一天的總數，刪留言不退還當日額度，也不保留被刪的留言編號
CREATE TABLE comment_flag_usage (user_id TEXT PRIMARY KEY, day INTEGER NOT NULL, used INTEGER NOT NULL);
CREATE TRIGGER comment_flag_added AFTER INSERT ON comment_flags BEGIN
  INSERT INTO comment_flag_usage (user_id, day, used)
  VALUES (NEW.user_id, (NEW.created_at + 28800000) / 86400000, 1)
  ON CONFLICT(user_id) DO UPDATE SET
    used = CASE WHEN day = excluded.day THEN used + 1 ELSE 1 END, day = excluded.day;
END;

-- 自刪、下架為軟刪除，清帳號的實體刪除則由外鍵處理
CREATE TRIGGER comment_removed AFTER UPDATE OF status ON comments WHEN NEW.status = 'deleted' BEGIN
  DELETE FROM comment_votes WHERE comment_id = NEW.id;
  DELETE FROM comment_flags WHERE comment_id = NEW.id;
END;
