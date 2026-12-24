CREATE TABLE IF NOT EXISTS groups (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, chat_id TEXT NOT NULL UNIQUE, enabled INTEGER NOT NULL DEFAULT 1, guard INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS products (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL, regular INTEGER NOT NULL CHECK(regular>0), promo INTEGER CHECK(promo>0 AND promo<=regular), promo_end INTEGER, promo_on INTEGER NOT NULL DEFAULT 0, days INTEGER NOT NULL CHECK(days BETWEEN 1 AND 3650), group_ids TEXT NOT NULL, provider TEXT NOT NULL CHECK(provider IN ('mp','infinite')), enabled INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY, product_id TEXT NOT NULL, title TEXT NOT NULL, email TEXT NOT NULL, telegram_id TEXT NOT NULL, telegram_name TEXT NOT NULL, amount INTEGER NOT NULL, days INTEGER NOT NULL, group_ids TEXT NOT NULL, provider TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','paid','revoked')), created INTEGER NOT NULL, paid_at INTEGER, payment_id TEXT, checkout_url TEXT, provider_slug TEXT, review TEXT, notified INTEGER NOT NULL DEFAULT 0, notify_attempt INTEGER NOT NULL DEFAULT 0,
 UNIQUE(provider,payment_id)
);
CREATE INDEX IF NOT EXISTS orders_telegram ON orders(telegram_id,created);
CREATE TABLE IF NOT EXISTS entitlements (
 order_id TEXT NOT NULL REFERENCES orders(id), group_id TEXT NOT NULL REFERENCES groups(id), telegram_id TEXT NOT NULL, expires INTEGER NOT NULL,
 PRIMARY KEY(order_id,group_id)
);
CREATE INDEX IF NOT EXISTS ent_id_group ON entitlements(telegram_id,group_id,expires);
CREATE TABLE IF NOT EXISTS invites (
 id TEXT PRIMARY KEY, group_id TEXT NOT NULL, telegram_id TEXT NOT NULL, url TEXT UNIQUE, expires INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS invites_owner ON invites(group_id,telegram_id,expires);
CREATE TABLE IF NOT EXISTS members (
 group_id TEXT NOT NULL, telegram_id TEXT NOT NULL, joined INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL, PRIMARY KEY(group_id,telegram_id)
);
CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, event TEXT NOT NULL, detail TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS results (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, from_day TEXT NOT NULL, to_day TEXT NOT NULL, wins INTEGER NOT NULL, losses INTEGER NOT NULL, source TEXT NOT NULL, note TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
