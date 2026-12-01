CREATE TABLE claimed_invites (
 digest TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE, role TEXT NOT NULL CHECK(role IN ('manager','sales'))
);
CREATE TRIGGER accept_dealer_staff AFTER INSERT ON claimed_invites BEGIN
 INSERT INTO team_members(owner,member,role) VALUES(NEW.owner,NEW.member,NEW.role)
 ON CONFLICT(owner,member) DO UPDATE SET role=excluded.role;
 DELETE FROM team_invites WHERE digest=NEW.digest;
 DELETE FROM claimed_invites WHERE digest=NEW.digest;
END;
