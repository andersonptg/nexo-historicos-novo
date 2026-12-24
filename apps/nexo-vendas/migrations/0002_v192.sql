CREATE TABLE IF NOT EXISTS signal_links (
 group_id TEXT NOT NULL REFERENCES groups(id), robot TEXT NOT NULL, PRIMARY KEY(group_id,robot)
);
CREATE TABLE IF NOT EXISTS owner_reference (
 id INTEGER PRIMARY KEY CHECK(id=1), telegram_id TEXT NOT NULL, updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS manual_access (
 group_id TEXT NOT NULL REFERENCES groups(id), telegram_id TEXT NOT NULL, granted_by TEXT NOT NULL,
 reason TEXT NOT NULL, granted_at INTEGER NOT NULL, PRIMARY KEY(group_id,telegram_id)
);
CREATE TABLE IF NOT EXISTS email_notices (
 order_id TEXT PRIMARY KEY REFERENCES orders(id), state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0,
 first_attempt INTEGER NOT NULL DEFAULT 0, next_attempt INTEGER NOT NULL DEFAULT 0, provider_id TEXT
);
