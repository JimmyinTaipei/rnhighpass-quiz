-- 不留原文、姓名或備註副本。實體清除帳號資料時一併移除關聯事件。
ALTER TABLE comments ADD COLUMN delete_source TEXT CHECK(delete_source IN ('author','admin','purge'));
ALTER TABLE comment_bans ADD COLUMN source_id TEXT REFERENCES comments(id) ON DELETE SET NULL;
CREATE TABLE comment_events (
  id INTEGER PRIMARY KEY,
  comment_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  reason TEXT,
  happened_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
);
CREATE INDEX comment_events_comment ON comment_events(comment_id,id);
CREATE INDEX comment_events_time ON comment_events(happened_at DESC,id DESC);
CREATE INDEX comments_deleted ON comments(created_at DESC,id) WHERE status='deleted';

-- 舊資料只補可證實的動作，舊刪除時間及來源無法可靠推算。
INSERT INTO comment_events(comment_id,action,happened_at)
SELECT id,'restore',reviewed_at FROM comments WHERE status='approved' AND reviewed_at IS NOT NULL;
CREATE TRIGGER comment_status_event AFTER UPDATE OF status ON comments
WHEN NEW.status<>OLD.status BEGIN
  INSERT INTO comment_events(comment_id,action,reason) VALUES(NEW.id,
    CASE NEW.status WHEN 'approved' THEN 'restore' WHEN 'hidden' THEN 'hide'
      ELSE COALESCE(NEW.delete_source,'unknown') END,
    CASE WHEN NEW.status='hidden' THEN NEW.hidden_reason ELSE OLD.hidden_reason END);
END;
CREATE TRIGGER comment_initial_hide AFTER INSERT ON comments WHEN NEW.status='hidden' BEGIN
  INSERT INTO comment_events(comment_id,action,reason) VALUES(NEW.id,'hide',NEW.hidden_reason);
END;
CREATE TRIGGER comment_ban_event AFTER INSERT ON comment_bans BEGIN
  INSERT INTO comment_events(comment_id,action) VALUES(NEW.source_id,'ban');
END;
CREATE TRIGGER comment_unban_event AFTER DELETE ON comment_bans BEGIN
  INSERT INTO comment_events(comment_id,action) VALUES(OLD.source_id,'unban');
END;
CREATE TRIGGER comment_pin_event AFTER UPDATE OF pinned ON comments
WHEN NEW.status='approved' AND NEW.pinned<>OLD.pinned BEGIN
  INSERT INTO comment_events(comment_id,action) VALUES(NEW.id,CASE WHEN NEW.pinned THEN 'pin' ELSE 'unpin' END);
END;
CREATE TRIGGER comment_reply_event AFTER UPDATE OF reply_at ON comments
WHEN NEW.status='approved' AND NEW.reply_at IS NOT NULL BEGIN
  INSERT INTO comment_events(comment_id,action) VALUES(NEW.id,'reply');
END;
