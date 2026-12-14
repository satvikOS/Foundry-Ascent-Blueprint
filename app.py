"""Run with python3 app.py --demo. Use a TLS proxy for a shared installation."""
import argparse
from collections import deque
from datetime import date
import getpass
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import sqlite3
import threading
import time
from urllib.parse import urlsplit

from coach import Coach
from store import Store

WEB = Path(__file__).resolve().with_name("web")
ASSETS = {
    "/": ("index.html", "text/html"),
    "/app.mjs": ("app.mjs", "text/javascript"),
    "/styles.css": ("style.css", "text/css"),
    "/dates.mjs": ("dates.mjs", "text/javascript"),
    "/chunker.mjs": ("chunker.mjs", "text/javascript"),
}
DEMO_EMAIL = "founder@example.test"
DEMO_PASSWORD = "demo-founder-local"


class BadRequest(Exception):
    pass


def field(body, key, limit, optional=False):
    value = body.get(key)
    if not isinstance(value, str) or len(value) > limit or (not optional and not value.strip()):
        raise BadRequest(f"Check the {key} field.")
    return value.strip()


class Application(ThreadingHTTPServer):
    def __init__(self, args, store, coach):
        super().__init__((args.host, args.port), Handler)
        self.store, self.coach = store, coach
        self.demo = args.demo
        self.origin = args.origin
        self.founder_limit, self.site_limit = args.founder_limit, args.site_limit
        self.auth_attempts = deque()
        self.auth_lock = threading.Lock()

    def allow_login(self):
        now = time.monotonic()
        with self.auth_lock:
            while self.auth_attempts and now - self.auth_attempts[0] > 60:
                self.auth_attempts.popleft()
            if len(self.auth_attempts) >= 25:
                return False
            self.auth_attempts.append(now)
            return True


class Handler(BaseHTTPRequestHandler):
    def setup(self):
        self.request.settimeout(15)
        super().setup()

    def log_message(self, *_):
        pass

    def send(self, status, content, mimetype="application/json", cookie=None):
        if mimetype == "application/json":
            content = json.dumps(content, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", mimetype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
        if cookie is not None:
            value, max_age = cookie
            secure = "; Secure" if self.server.origin.startswith("https://") else ""
            self.send_header("Set-Cookie", f"foundry_session={value}; Path=/; HttpOnly; SameSite=Strict; Max-Age={max_age}{secure}")
        self.end_headers()
        try:
            self.wfile.write(content)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def error(self, status, message):
        self.send(status, {"error": message})

    def token(self):
        try:
            cookie = SimpleCookie(self.headers.get("Cookie", ""))
        except CookieError:
            return ""
        value = cookie.get("foundry_session")
        return value.value if value and len(value.value) <= 128 else ""

    def body(self):
        if self.headers.get_content_type() != "application/json":
            raise BadRequest("Use JSON for this request.")
        try:
            size = int(self.headers.get("Content-Length", ""))
            if not 0 < size <= 16_384:
                raise ValueError()
            value = json.loads(self.rfile.read(size))
        except (ValueError, TimeoutError):
            raise BadRequest("Request must be valid JSON under 16 KB.") from None
        if not isinstance(value, dict):
            raise BadRequest("Request must be a JSON object.")
        return value

    def do_GET(self):
        path = urlsplit(self.path).path
        if path in ASSETS:
            file, mimetype = ASSETS[path]
            return self.send(200, (WEB / file).read_bytes(), mimetype)
        if path == "/api/health":
            return self.send(200, {"status": "ok", "mode": "offline" if self.server.coach.client is None else "local",
                                   "demo": self.server.demo})
        if path == "/api/workspace":
            founder = self.server.store.identity(self.token())
            if founder is not None:
                return self.send(200, self.server.store.workspace(founder))
            return self.error(401, "Sign in to open your workspace.")
        self.error(404, "Page not found.")

    def do_POST(self):
        if self.headers.get("Origin") != self.server.origin:
            return self.error(403, "Open the app at its configured origin.")
        path = urlsplit(self.path).path
        try:
            body = self.body()
            store = self.server.store
            if path == "/api/login":
                return self.login(store, body)
            founder = store.identity(self.token())
            if founder is None:
                return self.error(401, "Sign in to open your workspace.")
            if path == "/api/logout":
                store.logout(self.token())
                return self.send(200, {"ok": True}, cookie=("", 0))
            if path == "/api/profile":
                store.profile(founder, field(body, "name", 120, True), field(body, "goal", 500, True))
            elif path in {"/api/note", "/api/action"}:
                kind = path.split("/")[-1]
                due_on = (body.get("due_on") or None) if kind == "action" else None
                if due_on is not None:
                    try:
                        if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", due_on):
                            raise ValueError
                        date.fromisoformat(due_on)
                    except (TypeError, ValueError):
                        raise BadRequest("Choose a valid action date.") from None
                store.add(founder, kind, field(body, "body", 1200), due_on)
            elif path == "/api/clear-chat":
                store.clear_chat(founder)
            elif path == "/api/chat":
                return self.chat(store, founder, body)
            else:
                match = re.fullmatch(r"/api/entry/([1-9][0-9]{0,14})", path)
                if not match:
                    return self.error(404, "Page not found.")
                entry = int(match[1])
                if body.get("remove") is True:
                    changed = store.remove(founder, entry)
                elif type(body.get("done")) is bool:
                    changed = store.update(founder, entry, body["done"])
                else:
                    raise BadRequest("Choose a valid entry action.")
                if not changed:
                    return self.error(404, "Entry not found.")
            self.send(200, {"ok": True})
        except BadRequest as exc:
            self.error(400, str(exc))

    def login(self, store, body):
        if not self.server.allow_login():
            return self.error(429, "Too many sign-in attempts. Try again in a minute.")
        email, password = field(body, "email", 254).lower(), body.get("password")
        if not isinstance(password, str) or not 1 <= len(password) <= 256:
            raise BadRequest("Check your password.")
        token = store.login(email, password)
        if token is None:
            return self.error(401, "Email or password is incorrect.")
        self.send(200, {"ok": True}, cookie=(token, 43200))

    def chat(self, store, founder, body):
        question = field(body, "message", 2000)
        private = body.get("private", False)
        if type(private) is not bool:
            raise BadRequest("Check the private mode setting.")
        key, context = store.begin_turn(founder, private, self.server.founder_limit, self.server.site_limit)
        if key is None:
            return self.error(429, context)
        try:
            reply = self.server.coach.reply(question, context)
        except Exception:
            store.end_turn(founder, key, None)
            return self.error(502, "The coaching provider could not answer. Check the model setup or try later.")
        if not store.end_turn(founder, key, None if private else (question, reply)):
            return self.error(409, "The conversation was cleared while the coach was replying.")
        self.send(200, {"reply": reply, "private": private})


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", help="Run a loopback-only offline workspace")
    parser.add_argument("--ollama-model", default="", help="Use this installed local Ollama model tag")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--origin", default=os.getenv("BLUEPRINT_ORIGIN"))
    parser.add_argument("--db", type=Path)
    parser.add_argument("--add-founder", metavar="EMAIL", help="Create a founder account and exit")
    parser.add_argument("--founder-limit", type=int, default=20)
    parser.add_argument("--site-limit", type=int, default=100)
    args = parser.parse_args()
    if not args.origin:
        args.origin = f"http://127.0.0.1:{args.port}"
    origin = urlsplit(args.origin)
    if not origin.netloc or origin.path or origin.query or origin.fragment or origin.username:
        parser.error("Set --origin to the full browser origin with no trailing slash.")
    if origin.scheme != "https" and args.origin != f"http://127.0.0.1:{args.port}":
        parser.error("Use HTTPS outside loopback.")
    if args.host != "127.0.0.1" and origin.scheme != "https":
        parser.error("A non-loopback bind requires a configured HTTPS reverse proxy.")
    if args.demo and (args.host != "127.0.0.1" or args.add_founder
                      or args.origin != f"http://127.0.0.1:{args.port}" or args.ollama_model):
        parser.error("Demo mode uses loopback and the offline model.")
    if min(args.founder_limit, args.site_limit) <= 0:
        parser.error("Turn limits must be positive.")
    db_path = args.db or Path(".data/demo.sqlite" if args.demo else ".data/workspace.sqlite")
    store = Store(db_path)
    if not args.demo and store.has_founder(DEMO_EMAIL):
        parser.error("Choose a clean database for a shared installation.")
    if args.add_founder:
        email = args.add_founder.strip().lower()
        if email == DEMO_EMAIL or len(email) > 254 or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
            parser.error("Enter a valid founder email.")
        password = getpass.getpass("Founder password (12–256 characters): ")
        if not 12 <= len(password) <= 256 or password != getpass.getpass("Confirm password: "):
            parser.error("Use a matching password of 12–256 characters.")
        try:
            store.add_founder(email, password)
        except sqlite3.IntegrityError:
            parser.error("That founder already exists.")
        return
    if args.demo and not store.has_founder(DEMO_EMAIL):
        store.add_founder(DEMO_EMAIL, DEMO_PASSWORD)
    try:
        coach = Coach(args.ollama_model)
    except ValueError as exc:
        parser.error(str(exc))
    if args.demo:
        print(f"Demo login  {DEMO_EMAIL}  /  {DEMO_PASSWORD}", flush=True)
    print(f"Workspace  {args.origin}  ({'Ollama' if coach.client else 'offline'} coach)", flush=True)
    with Application(args, store, coach) as server:
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
