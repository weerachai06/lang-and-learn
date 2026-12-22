-- A YouTube video with Korean captions translated to Thai. Shared by everyone once published.
CREATE TABLE videos (
  id TEXT PRIMARY KEY, -- YouTube video id
  title TEXT NOT NULL,
  channel TEXT NOT NULL,
  context TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE captions (
  video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  at_s INTEGER NOT NULL,
  ko TEXT NOT NULL,
  th TEXT NOT NULL DEFAULT '',
  unsure INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (video_id, seq)
);
