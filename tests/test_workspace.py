import argparse
import http.client
import io
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch

from app import Application
from coach import Coach
from store import Store


class WorkspaceTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.store = Store(Path(tmp.name) / "test.sqlite")
        for email in ("first@example.test", "second@example.test"):
            cls.store.add_founder(email, "workspace-test-password")
        coach = Coach()
        config = argparse.Namespace(host="127.0.0.1", port=0, demo=False, origin="", founder_limit=3, site_limit=10)
        cls.server = Application(config, cls.store, coach)
        cls.port = cls.server.server_address[1]
        cls.origin = cls.server.origin = f"http://127.0.0.1:{cls.port}"
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.addClassCleanup(cls.server.server_close)
        cls.addClassCleanup(cls.thread.join)
        cls.addClassCleanup(cls.server.shutdown)

    def call(self, path, data=None, cookie="", origin=None):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=4)
        headers = {"Cookie": cookie}
        if data is not None:
            headers.update({"Origin": self.origin if origin is None else origin, "Content-Type": "application/json"})
        try:
            connection.request("GET" if data is None else "POST", "/api/" + path,
                               body=json.dumps(data) if data is not None else None, headers=headers)
            response = connection.getresponse()
            return response.status, json.loads(response.read()), response.getheader("Set-Cookie")
        finally:
            connection.close()

    def login(self, email):
        result, _, cookie = self.call("login", {"email": email, "password": "workspace-test-password"})
        self.assertEqual(result, 200)
        self.assertIn("HttpOnly", cookie)
        return cookie.split(";", 1)[0]

    def test_founder_workflow_and_isolation(self):
        first, second = self.login("first@example.test"), self.login("second@example.test")
        self.assertEqual(self.call("workspace")[0], 401)
        self.assertEqual(self.call("profile", {"name": "Forge Studio", "goal": "Get a paid pilot"}, first,
                                   origin="https://elsewhere.example")[0], 403)
        self.assertEqual(self.call("profile", {"name": "Forge Studio", "goal": "Get a paid pilot"}, first)[0], 200)
        self.assertEqual(self.call("note", {"body": "Two buyers asked about pickup"}, first)[0], 200)
        self.assertEqual(self.call("action", {"body": "Offer a paid trial", "due_on": "2027-02-03"}, first)[0], 200)
        status, saved, _ = self.call("chat", {"message": "What can I do?"}, first)
        self.assertEqual(status, 200)
        self.assertIn("Two buyers asked", saved["reply"])
        status, private, _ = self.call("chat", {"message": "Private draft", "private": True}, first)
        self.assertEqual(status, 200)
        self.assertNotIn("buyers", private["reply"])
        _, workspace, _ = self.call("workspace", cookie=first)
        self.assertEqual(len(workspace["entries"]), 4)
        self.assertNotIn("Private draft", json.dumps(workspace))
        action_entry = next(item for item in workspace["entries"] if item["kind"] == "action")
        self.assertEqual(action_entry["due_on"], "2027-02-03")
        action = action_entry["id"]
        self.assertEqual(self.call("action", {"body": "Bad date", "due_on": "2027-02-30"}, first)[0], 400)
        self.assertEqual(self.call(f"entry/{action}", {"done": True}, second)[0], 404)
        self.assertEqual(self.call(f"entry/{action}", {"done": True}, first)[0], 200)
        self.assertEqual(self.call("workspace", cookie=second)[1]["entries"], [])
        self.assertEqual(self.call("chat", {"message": "Give me a checklist"}, first)[0], 200)
        self.assertEqual(self.call("chat", {"message": "Over limit"}, first)[0], 429)
        self.assertEqual(self.call("clear-chat", {}, first)[0], 200)
        self.assertEqual([item["kind"] for item in self.call("workspace", cookie=first)[1]["entries"]],
                         ["note", "action"])
        self.assertEqual(self.call("logout", {}, first)[0], 200)
        self.assertEqual(self.call("workspace", cookie=first)[0], 401)


class OllamaAdapterTest(unittest.TestCase):
    def test_chat_payload_stays_on_loopback(self):
        coach = Coach("test-model:4b")
        with patch.object(coach.client, "open", return_value=io.BytesIO(b'{"message":{"content":"Try a paid test."}}')) as send:
            self.assertEqual(coach.reply("What now?", {"goal": "Paid trial"}), "Try a paid test.")
        request = send.call_args.args[0]
        self.assertEqual(request.full_url, "http://127.0.0.1:11434/api/chat")
        payload = json.loads(request.data)
        self.assertEqual(payload["model"], "test-model:4b")
        self.assertIn("Paid trial", payload["messages"][-1]["content"])
        with self.assertRaises(ValueError):
            Coach("example:cloud")
