-- Price-alert subscribers. Run once in Cloudflare → Storage & databases → D1 → price-alerts → Console.
CREATE TABLE IF NOT EXISTS subscribers (
  email TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  providers TEXT NOT NULL DEFAULT '',
  confirmed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  confirm_sent_at TEXT,
  confirmed_at TEXT
);
CREATE INDEX IF NOT EXISTS subscribers_confirmed ON subscribers (confirmed);
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
