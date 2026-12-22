CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  scenario_id TEXT NOT NULL REFERENCES scenarios(id),
  started_at INTEGER NOT NULL,
  seconds INTEGER NOT NULL
);
CREATE INDEX sessions_started_at ON sessions(started_at DESC);

CREATE TABLE turns (
  session_id TEXT NOT NULL REFERENCES sessions(id),
  seq INTEGER NOT NULL,
  speaker TEXT NOT NULL CHECK (speaker IN ('user', 'ai')),
  text TEXT NOT NULL,
  at_ms INTEGER NOT NULL,
  PRIMARY KEY (session_id, seq)
);
