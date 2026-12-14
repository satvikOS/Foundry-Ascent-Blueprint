"""SQLite schema. Every application query is scoped to the authenticated founder."""
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets
import sqlite3
import time


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def password_hash(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()


class Store:
    def __init__(self, path):
        self.path = path
        path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        with self.connect() as db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS founders (
                    id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL,
                    salt BLOB NOT NULL, password_hash TEXT NOT NULL,
                    name TEXT NOT NULL DEFAULT '', goal TEXT NOT NULL DEFAULT '',
                    turn_key TEXT, locked_until INTEGER NOT NULL DEFAULT 0
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    digest TEXT PRIMARY KEY, founder_id INTEGER NOT NULL
                        REFERENCES founders(id) ON DELETE CASCADE, expires INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS entries (
                    id INTEGER PRIMARY KEY, founder_id INTEGER NOT NULL
                        REFERENCES founders(id) ON DELETE CASCADE,
                    kind TEXT NOT NULL CHECK (kind IN ('note', 'action', 'founder', 'coach')),
                    body TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, due_on TEXT
                );
                CREATE INDEX IF NOT EXISTS entries_by_founder ON entries(founder_id, kind, id);
                CREATE TABLE IF NOT EXISTS daily_usage (
                    founder_id INTEGER NOT NULL REFERENCES founders(id) ON DELETE CASCADE,
                    day TEXT NOT NULL, turns INTEGER NOT NULL, PRIMARY KEY (founder_id, day)
                );
            """)
            if "due_on" not in {row["name"] for row in db.execute("PRAGMA table_info(entries)")}:
                db.execute("ALTER TABLE entries ADD COLUMN due_on TEXT")

    @contextmanager
    def connect(self):
        db = sqlite3.connect(self.path)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        try:
            with db:
                yield db
        finally:
            db.close()

    def add_founder(self, email, password):
        salt = secrets.token_bytes(16)
        with self.connect() as db:
            db.execute(
                "INSERT INTO founders(email,salt,password_hash) VALUES (?,?,?)",
                (email, salt, password_hash(password, salt)),
            )

    def has_founder(self, email):
        with self.connect() as db:
            return db.execute("SELECT 1 FROM founders WHERE email=?", (email,)).fetchone() is not None

    def login(self, email, password):
        with self.connect() as db:
            row = db.execute("SELECT * FROM founders WHERE email=?", (email,)).fetchone()
            actual = password_hash(password, row["salt"] if row else bytes(16))
            if not hmac.compare_digest(actual, row["password_hash"] if row else "0" * 128) or row is None:
                return None
            token = secrets.token_urlsafe(32)
            db.execute("DELETE FROM sessions WHERE expires<=?", (int(time.time()),))
            db.execute("INSERT INTO sessions VALUES (?,?,?)", (digest(token), row["id"], int(time.time()) + 43200))
            return token

    def identity(self, token):
        with self.connect() as db:
            row = db.execute(
                "SELECT founder_id FROM sessions WHERE digest=? AND expires>?", (digest(token), int(time.time()))
            ).fetchone()
            return row["founder_id"] if row else None

    def logout(self, token):
        with self.connect() as db:
            db.execute("DELETE FROM sessions WHERE digest=?", (digest(token),))

    def workspace(self, founder_id):
        with self.connect() as db:
            profile = db.execute("SELECT name,goal FROM founders WHERE id=?", (founder_id,)).fetchone()
            rows = db.execute(
                "SELECT id,kind,body,done,due_on FROM entries WHERE founder_id=? ORDER BY id", (founder_id,)
            )
            return {**dict(profile), "entries": [dict(row) for row in rows]}

    def profile(self, founder_id, name, goal):
        with self.connect() as db:
            db.execute("UPDATE founders SET name=?,goal=? WHERE id=?", (name, goal, founder_id))

    def add(self, founder_id, kind, body, due_on=None):
        with self.connect() as db:
            db.execute("INSERT INTO entries(founder_id,kind,body,due_on) VALUES (?,?,?,?)",
                       (founder_id, kind, body, due_on))

    def update(self, founder_id, entry_id, done):
        with self.connect() as db:
            return db.execute(
                "UPDATE entries SET done=? WHERE id=? AND founder_id=? AND kind='action'",
                (done, entry_id, founder_id),
            ).rowcount == 1

    def remove(self, founder_id, entry_id):
        with self.connect() as db:
            return db.execute(
                "DELETE FROM entries WHERE id=? AND founder_id=? AND kind IN ('note','action')",
                (entry_id, founder_id),
            ).rowcount == 1

    def clear_chat(self, founder_id):
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("UPDATE founders SET turn_key=NULL,locked_until=0 WHERE id=?", (founder_id,))
            db.execute("DELETE FROM entries WHERE founder_id=? AND kind IN ('founder','coach')", (founder_id,))

    def begin_turn(self, founder_id, private, founder_limit, site_limit):
        now = datetime.now(timezone.utc)
        day = now.date().isoformat()
        key = secrets.token_hex(16)
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM daily_usage WHERE day<?", ((now.date() - timedelta(days=7)).isoformat(),))
            row = db.execute("SELECT name,goal,locked_until FROM founders WHERE id=?", (founder_id,)).fetchone()
            if row["locked_until"] > int(now.timestamp()):
                return None, "A reply is already in progress."
            usage = db.execute(
                "SELECT COALESCE(SUM(turns),0) AS total,"
                "COALESCE(SUM(CASE WHEN founder_id=? THEN turns ELSE 0 END),0) AS personal "
                "FROM daily_usage WHERE day=?", (founder_id, day)
            ).fetchone()
            if usage["personal"] >= founder_limit or usage["total"] >= site_limit:
                return None, "Daily coaching limit reached. Try again after midnight UTC."
            db.execute(
                "INSERT INTO daily_usage VALUES (?,?,1) ON CONFLICT(founder_id,day) DO UPDATE SET turns=turns+1",
                (founder_id, day),
            )
            db.execute(
                "UPDATE founders SET turn_key=?,locked_until=? WHERE id=?",
                (key, int(now.timestamp()) + 90, founder_id),
            )
            if private:
                return key, {}
            notes = db.execute(
                "SELECT body FROM entries WHERE founder_id=? AND kind='note' ORDER BY id DESC LIMIT 5", (founder_id,)
            )
            history = db.execute(
                "SELECT kind,body FROM entries WHERE founder_id=? AND kind IN ('founder','coach') ORDER BY id DESC LIMIT 8",
                (founder_id,),
            )
            return key, {
                "venture": row["name"], "goal": row["goal"], "notes": [n["body"] for n in notes],
                "recent": list(reversed([dict(item) for item in history])),
            }

    def end_turn(self, founder_id, key, saved):
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            changed = db.execute(
                "UPDATE founders SET turn_key=NULL,locked_until=0 WHERE id=? AND turn_key=?", (founder_id, key)
            ).rowcount
            if changed and saved is not None:
                db.executemany(
                    "INSERT INTO entries(founder_id,kind,body) VALUES (?,?,?)",
                    [(founder_id, "founder", saved[0]), (founder_id, "coach", saved[1])],
                )
            return changed == 1
