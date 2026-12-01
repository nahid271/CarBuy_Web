ALTER TABLE members ADD COLUMN recovery_digest TEXT;
CREATE UNIQUE INDEX members_recovery ON members(recovery_digest) WHERE recovery_digest IS NOT NULL;
CREATE TABLE dealer_reviews (
 id TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE, revision INTEGER NOT NULL,
 decision TEXT NOT NULL, method TEXT NOT NULL, reviewed INTEGER NOT NULL
);
