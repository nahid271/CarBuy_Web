ALTER TABLE members ADD COLUMN public_profile INTEGER NOT NULL DEFAULT 0;
CREATE TABLE team_invites (
 digest TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 phone TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('manager','sales')), expires INTEGER NOT NULL
);
CREATE INDEX team_invites_owner ON team_invites(owner);
CREATE TABLE team_members (
 owner TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE, member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK(role IN ('manager','sales')), PRIMARY KEY(owner,member), CHECK(owner<>member)
);
