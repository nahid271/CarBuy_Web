PRAGMA foreign_keys = ON;
CREATE TABLE members (
 id TEXT PRIMARY KEY, handle TEXT UNIQUE, password_hash TEXT, google_sub TEXT UNIQUE, email TEXT,
 phone TEXT UNIQUE, display_name TEXT NOT NULL DEFAULT '', district TEXT NOT NULL DEFAULT '',
 role TEXT NOT NULL DEFAULT 'buyer', lang TEXT NOT NULL DEFAULT 'en', alerts INTEGER NOT NULL DEFAULT 0,
 requested_plan TEXT NOT NULL DEFAULT 'free', created INTEGER NOT NULL, deleted INTEGER
);
CREATE TABLE sessions (digest TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE, created INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX sessions_owner ON sessions(member);
CREATE TABLE challenges (digest TEXT PRIMARY KEY, kind TEXT NOT NULL, payload TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE showrooms (
 member TEXT PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE, category TEXT NOT NULL,
 details TEXT NOT NULL, legal_cipher TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', revised INTEGER NOT NULL,
 review_method TEXT, reviewed INTEGER
);
CREATE TABLE shortlist (
 member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE, listing TEXT NOT NULL,
 note TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(member,listing)
);
CREATE TABLE membership_requests (
 id TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 plan TEXT NOT NULL, fee INTEGER NOT NULL, created INTEGER NOT NULL
);
