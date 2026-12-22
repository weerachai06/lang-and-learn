-- A link to one video that works without signing in. Random, so it cannot be guessed from the YouTube id.
ALTER TABLE videos ADD COLUMN share_id TEXT;
UPDATE videos SET share_id = lower(hex(randomblob(16))) WHERE share_id IS NULL;
CREATE UNIQUE INDEX videos_share ON videos(share_id);
