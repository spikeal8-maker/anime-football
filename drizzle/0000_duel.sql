CREATE TABLE IF NOT EXISTS football_duels (
  id TEXT PRIMARY KEY NOT NULL,
  host_hash TEXT NOT NULL,
  guest_hash TEXT NOT NULL,
  expires INTEGER NOT NULL,
  rev INTEGER NOT NULL,
  state TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS football_duels_expires ON football_duels(expires);
