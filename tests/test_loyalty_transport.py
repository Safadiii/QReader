"""Provider boundary checks with disposable keys, loopback traffic and no customer tokens."""
import base64
import os
import secrets
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from unittest.mock import patch, MagicMock

from cryptography.hazmat.primitives import serialization
from py_vapid import Vapid
from modules.notifications import providers
from modules.loyalty.delivery import google_refresh
from modules.wallet import push


class Transport(unittest.TestCase):
    def test_browser_delivery(self):
        received = []
        class Receiver(BaseHTTPRequestHandler):
            def do_POST(self):
                received.append((self.headers, self.rfile.read(int(self.headers["Content-Length"]))))
                self.send_response(201)
                self.end_headers()

            def log_message(self,*args):
                pass

        def encoded(data):
            return base64.urlsafe_b64encode(data).decode().rstrip("=")

        sender, recipient = Vapid(), Vapid()
        sender.generate_keys()
        recipient.generate_keys()
        key = recipient.public_key.public_bytes(serialization.Encoding.X962,serialization.PublicFormat.UncompressedPoint)
        server = HTTPServer(("127.0.0.1",0), Receiver)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        with patch.dict(os.environ, ALOCUP_ENV="development", WEB_PUSH_EXTRA_HOSTS="127.0.0.1",
                        VAPID_PRIVATE_KEY=sender.private_pem().decode(),VAPID_SUBJECT="mailto:test@example.org",
                        NO_PROXY="127.0.0.1"):
            result = providers.send_web_push(f"http://127.0.0.1:{server.server_port}/test",
                    encoded(key),encoded(secrets.token_bytes(16)),"Moda","Demo message",{"url":"/club/demo"})
        self.assertTrue(result.ok, result.error)
        headers, data = received[0]
        self.assertTrue(headers.get("Authorization"))
        self.assertEqual(headers.get("Content-Encoding"),"aes128gcm")
        self.assertNotIn(b"Demo message",data)
        self.assertFalse(providers.allowed_web_push_endpoint("http://localhost/demo"))

    def test_apple_transient_failure_and_removed_pass(self):
        with patch.object(push,"configured",return_value=True), patch.object(push,"_cert_files",return_value=("a","b")), patch.object(push.httpx,"Client") as http:
            client = http.return_value.__enter__.return_value
            client.post.return_value = MagicMock(status_code=503,is_success=False,text="")
            with self.assertRaises(RuntimeError):
                push.push(["sample"],strict=True)
            client.post.return_value = MagicMock(status_code=410,is_success=False,text="")
            self.assertEqual(push.push(["sample"],strict=True),["sample"])

    def test_google_balance_payload(self):
        with patch.dict(os.environ,GOOGLE_WALLET_ISSUER_ID="demo",GOOGLE_WALLET_SA_EMAIL="issuer",
                        GOOGLE_WALLET_SA_KEY="unused"),patch("modules.loyalty.delivery.jwt.encode",return_value="demo"),patch("httpx.post") as post,patch("httpx.patch") as update:
            post.return_value.raise_for_status.return_value.json.return_value={"access_token":"sample"}
            google_refresh("store-card",dict(lang="tr",tier=2,goal=8,stamps=5,reward_name="Tea",perks=1,points=180,credit=975))
            body=update.call_args.kwargs["json"]
            self.assertEqual(body["secondaryLoyaltyPoints"]["balance"]["string"],"180 puan · ₺9.75")
            self.assertEqual(body["loyaltyPoints"]["balance"]["string"],"5/8")
