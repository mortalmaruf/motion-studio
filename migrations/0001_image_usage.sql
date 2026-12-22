-- Motion Studio Phase 2: Daily UTC image generation limits
-- Visitor rows store a salted SHA-256 hash only (never raw IP addresses).

CREATE TABLE IF NOT EXISTS image_usage_visitor (
  day_utc TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day_utc, visitor_hash)
);

CREATE TABLE IF NOT EXISTS image_usage_daily (
  day_utc TEXT NOT NULL PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0
);
