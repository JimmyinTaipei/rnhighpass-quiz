PRAGMA defer_foreign_keys = true;

CREATE TABLE comments_v3 (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  parent_id TEXT,
  body TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'supplement' CHECK (kind IN ('supplement','question')),
  subkind TEXT CHECK (subkind IS NULL OR (kind = 'supplement' AND subkind IN ('mnemonic','related','clinical'))),
  anon_no INTEGER NOT NULL CHECK (anon_no > 0),
  display_name TEXT CHECK (length(display_name) BETWEEN 1 AND 50),
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('approved','hidden','deleted')),
  hidden_reason TEXT CHECK (hidden_reason IN ('words','flags')),
  hidden_at INTEGER,
  pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0,1)),
  reply_body TEXT,
  reply_at INTEGER,
  reply_seen_at INTEGER,
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER
);

WITH authors AS (
  SELECT target_id, user_id, ROW_NUMBER() OVER (
    PARTITION BY target_id ORDER BY MIN(created_at), user_id
  ) AS n FROM comments GROUP BY target_id, user_id
)
INSERT INTO comments_v3 (id,target_type,target_id,user_id,parent_id,body,kind,anon_no,status,
  pinned,reply_body,reply_at,reply_seen_at,created_at,reviewed_at)
SELECT id,target_type,target_id,user_id,parent_id,CASE WHEN status='approved' THEN body ELSE '' END,
  CASE WHEN kind='erratum' THEN 'question' ELSE kind END, n,
  CASE WHEN status='approved' THEN status ELSE 'deleted' END,
  CASE WHEN status='approved' THEN pinned ELSE 0 END,
  CASE WHEN status='approved' THEN reply_body END, CASE WHEN status='approved' THEN reply_at END,
  CASE WHEN status='approved' THEN reply_seen_at END, created_at, reviewed_at
FROM comments JOIN authors USING(target_id,user_id);

-- 先保留互動再移除舊外鍵，避免 DROP 父表時連鎖刪除。還原完才掛上額度 trigger。
CREATE TABLE votes_backup AS SELECT * FROM comment_votes;
CREATE TABLE flags_backup AS SELECT * FROM comment_flags;
DROP TRIGGER comment_removed;
DROP TABLE comment_flags;
DROP TABLE comment_votes;
DROP TABLE comments;
ALTER TABLE comments_v3 RENAME TO comments;
CREATE INDEX comments_target ON comments(target_type, target_id, status, created_at);
CREATE INDEX comments_status ON comments(status, created_at);
CREATE INDEX comments_user ON comments(user_id, created_at);
CREATE INDEX comments_author ON comments(target_id, user_id);
CREATE INDEX comments_reply_unread ON comments(user_id, reply_at);
CREATE INDEX comments_hidden ON comments(hidden_at) WHERE status='hidden';

CREATE TABLE comment_bans (
  user_id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  note TEXT,
  ban_id TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16))))
);

-- 實體清除帳號資料後仍不重用代號，只保留每題最大號，沒有帳號資訊。
CREATE TABLE comment_numbers (target_id TEXT PRIMARY KEY, last_no INTEGER NOT NULL);
INSERT INTO comment_numbers SELECT target_id, MAX(anon_no) FROM comments GROUP BY target_id;
CREATE TRIGGER comment_number_added AFTER INSERT ON comments BEGIN
  INSERT INTO comment_numbers VALUES (NEW.target_id, NEW.anon_no)
  ON CONFLICT(target_id) DO UPDATE SET last_no=excluded.last_no WHERE last_no < excluded.last_no;
END;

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
  reason TEXT CHECK (reason IN ('incorrect','inappropriate','other')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (comment_id, user_id)
);
CREATE INDEX comment_flags_user ON comment_flags(user_id, created_at);
CREATE INDEX comment_flags_open ON comment_flags(comment_id, reason) WHERE reason IS NOT NULL;
INSERT INTO comment_votes SELECT * FROM votes_backup WHERE comment_id IN (SELECT id FROM comments WHERE status='approved');
INSERT INTO comment_flags SELECT * FROM flags_backup WHERE comment_id IN (SELECT id FROM comments WHERE status='approved');
DROP TABLE votes_backup;
DROP TABLE flags_backup;
UPDATE comments SET status='hidden', hidden_reason='flags',
  hidden_at=(SELECT MAX(created_at) FROM comment_flags WHERE comment_id=comments.id AND reason IS NOT NULL)
WHERE id IN (SELECT comment_id FROM comment_flags WHERE reason IS NOT NULL GROUP BY comment_id HAVING COUNT(*) >= 3);

CREATE TRIGGER comment_flag_added AFTER INSERT ON comment_flags BEGIN
  INSERT INTO comment_flag_usage (user_id, day, used)
  VALUES (NEW.user_id, (NEW.created_at + 28800000) / 86400000, 1)
  ON CONFLICT(user_id) DO UPDATE SET
    used = CASE WHEN day = excluded.day THEN used + 1 ELSE 1 END, day = excluded.day;
  UPDATE comments SET status='hidden', hidden_reason='flags', hidden_at=NEW.created_at
    WHERE id=NEW.comment_id AND status='approved'
      AND (SELECT COUNT(*) FROM comment_flags WHERE comment_id=NEW.comment_id AND reason IS NOT NULL) >= 3;
END;
CREATE TRIGGER comment_restored AFTER UPDATE OF status ON comments
WHEN OLD.status='hidden' AND NEW.status='approved' BEGIN
  UPDATE comment_flags SET reason=NULL WHERE comment_id=NEW.id AND reason IS NOT NULL;
END;
CREATE TRIGGER comment_removed AFTER UPDATE OF status ON comments WHEN NEW.status='deleted' BEGIN
  UPDATE comments SET body='', display_name=NULL, pinned=0, reply_body=NULL, reply_at=NULL,
    reply_seen_at=NULL, hidden_reason=NULL, hidden_at=NULL WHERE id=NEW.id;
  DELETE FROM comment_votes WHERE comment_id=NEW.id;
  DELETE FROM comment_flags WHERE comment_id=NEW.id;
END;
