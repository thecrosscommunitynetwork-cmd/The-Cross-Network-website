-- Finance ledger and audit trail for The Cross Community Network CIC.
-- SQLite, written for Cloudflare D1. Money is always whole pence (INTEGER).
-- Stage 1 of sidequest/docs/payments-finance-plan.md.

CREATE TABLE IF NOT EXISTS suppliers (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  contact     TEXT NOT NULL DEFAULT '',
  notes       TEXT NOT NULL DEFAULT '',
  created_by  TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

-- Every money movement, in or out. Rows are never changed or deleted:
-- a mistake is put right by adding a reversing row (reverses_id).
CREATE TABLE IF NOT EXISTS transactions (
  id              INTEGER PRIMARY KEY,
  occurred_at     TEXT NOT NULL,                 -- ISO date or date-time of the payment
  kind            TEXT NOT NULL CHECK (kind IN ('membership','donation','fundraising','service','competition','business','refund','expense','other')),
  direction       TEXT NOT NULL CHECK (direction IN ('in','out')),
  gross_pence     INTEGER NOT NULL CHECK (gross_pence >= 0),
  fee_pence       INTEGER NOT NULL DEFAULT 0 CHECK (fee_pence >= 0),
  net_pence       INTEGER NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'GBP',
  stripe_ref      TEXT,                          -- e.g. ch_..., pi_..., in_..., re_...
  source_event_id TEXT,                          -- the Stripe event that created it, if any
  member_ref      TEXT,                          -- membership reference, never an email
  supplier_id     INTEGER REFERENCES suppliers(id),
  category        TEXT NOT NULL DEFAULT '',
  description     TEXT NOT NULL DEFAULT '',
  reverses_id     INTEGER UNIQUE REFERENCES transactions(id),
  created_by      TEXT NOT NULL,
  created_at      TEXT NOT NULL,
  CHECK (net_pence = gross_pence - fee_pence),
  UNIQUE (stripe_ref, kind)
);
CREATE INDEX IF NOT EXISTS tx_when ON transactions(occurred_at);
CREATE INDEX IF NOT EXISTS tx_kind ON transactions(kind);

CREATE TRIGGER IF NOT EXISTS tx_no_update BEFORE UPDATE ON transactions
BEGIN SELECT RAISE(ABORT, 'transactions are append-only: add a reversing entry instead'); END;
CREATE TRIGGER IF NOT EXISTS tx_no_delete BEFORE DELETE ON transactions
BEGIN SELECT RAISE(ABORT, 'transactions are append-only: add a reversing entry instead'); END;

-- Stripe webhook events already seen. Makes processing idempotent.
CREATE TABLE IF NOT EXISTS stripe_events (
  event_id     TEXT PRIMARY KEY,
  type         TEXT NOT NULL,
  received_at  TEXT NOT NULL,
  result       TEXT NOT NULL DEFAULT ''
);

-- Who did what in the admin screens. Also append-only.
CREATE TABLE IF NOT EXISTS audit_log (
  id         INTEGER PRIMARY KEY,
  at         TEXT NOT NULL,
  actor      TEXT NOT NULL,
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  TEXT NOT NULL DEFAULT '',
  detail     TEXT NOT NULL DEFAULT '{}'
);
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit log is append-only'); END;
