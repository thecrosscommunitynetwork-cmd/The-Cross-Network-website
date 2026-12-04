-- Website accounts and app data for The Magpye Map (Cloudflare D1, SQLite).
-- The app on themagpyemap.co.uk keeps its data here; the Claude-hosted copy keeps its own.

-- Signed-in people. Only the email is kept; there are no passwords.
CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,               -- random, e.g. u3k9...
  email       TEXT NOT NULL UNIQUE,           -- lower case
  created_at  INTEGER NOT NULL,
  last_login  INTEGER NOT NULL
);

-- Sessions. Only a SHA-256 hash of the cookie value is stored.
CREATE TABLE IF NOT EXISTS sessions (
  hash        TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id),
  expires     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

-- One pending sign-in per email: a 6-digit code and a one-tap link, both hashed.
CREATE TABLE IF NOT EXISTS login_codes (
  email       TEXT PRIMARY KEY,
  code_hash   TEXT NOT NULL,
  link_hash   TEXT NOT NULL,
  expires     INTEGER NOT NULL,
  tries       INTEGER NOT NULL DEFAULT 0
);

-- App data, one row per document ("collection/id"), the same shape the app uses in Claude.
-- Deleted documents keep a row with del = 1 so other devices learn about the delete.
CREATE TABLE IF NOT EXISTS docs (
  path        TEXT PRIMARY KEY,
  coll        TEXT NOT NULL,
  data        TEXT,
  t           INTEGER NOT NULL,
  del         INTEGER NOT NULL DEFAULT 0,
  by_user     TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS docs_coll_t ON docs(coll, t);
CREATE INDEX IF NOT EXISTS docs_t ON docs(t);

-- Uploaded photos (small, already resized by the app).
CREATE TABLE IF NOT EXISTS files (
  id          TEXT PRIMARY KEY,
  owner       TEXT NOT NULL,
  type        TEXT NOT NULL,
  data        BLOB NOT NULL,
  created_at  INTEGER NOT NULL
);

-- Rate limits: a count per key per time window.
CREATE TABLE IF NOT EXISTS rate_limits (
  key         TEXT PRIMARY KEY,
  win         INTEGER NOT NULL,
  n           INTEGER NOT NULL
);

-- Server errors, so problems can be diagnosed without exposing details to visitors. No emails or codes.
CREATE TABLE IF NOT EXISTS error_log (
  id    INTEGER PRIMARY KEY,
  at    INTEGER NOT NULL,
  where_ TEXT NOT NULL,
  detail TEXT NOT NULL
);

-- Live event listings fetched from Ticketmaster and Skiddle, kept for 3 hours per map spot.
CREATE TABLE IF NOT EXISTS events_cache (
  key   TEXT PRIMARY KEY,
  at    INTEGER NOT NULL,
  data  TEXT NOT NULL
);
