CREATE TABLE IF NOT EXISTS group_cards (
 group_id TEXT PRIMARY KEY REFERENCES groups(id),
 listed INTEGER NOT NULL DEFAULT 0 CHECK(listed IN (0,1)),
 description TEXT NOT NULL DEFAULT '',
 photo_b64 TEXT,
 updated INTEGER NOT NULL
);
