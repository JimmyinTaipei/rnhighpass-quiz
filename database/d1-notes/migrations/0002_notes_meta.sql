ALTER TABLE notes ADD COLUMN title TEXT;
ALTER TABLE notes ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;
ALTER TABLE notes ADD COLUMN bg_color TEXT CHECK (bg_color IS NULL OR bg_color IN ('cream','mint','mist','blush'));
CREATE INDEX notes_user_pinned_updated ON notes(user_id, pinned DESC, updated_at DESC);
