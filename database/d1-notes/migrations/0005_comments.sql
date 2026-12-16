CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  email_mask TEXT NOT NULL, -- 只存送出當下的遮罩，僅站長可讀
  parent_id TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','deleted')),
  reply_body TEXT,
  reply_at INTEGER,
  created_at INTEGER NOT NULL, -- epoch ms
  reviewed_at INTEGER
);
CREATE INDEX comments_target ON comments(target_type, target_id, status, created_at);
CREATE INDEX comments_status ON comments(status, created_at);
CREATE INDEX comments_user ON comments(user_id, created_at);
