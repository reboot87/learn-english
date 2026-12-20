#!/usr/bin/env python3
"""Tests for the optional trusted-HTTPS launcher configuration."""
import importlib.util
import shutil
import ssl
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("little_english_server", ROOT / "tools" / "server.py")
server = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(server)

class HttpsConfigTests(unittest.TestCase):
    def test_http_default(self):
        self.assertEqual(server.resolve_tls_config({}), (None, None))

    def test_certificate_and_key_must_be_paired(self):
        with self.assertRaises(ValueError):
            server.resolve_tls_config({"LE_HTTPS_CERT": "cert.pem"})
        with self.assertRaises(ValueError):
            server.resolve_tls_config({"LE_HTTPS_KEY": "key.pem"})

    def test_missing_certificate_is_rejected(self):
        with self.assertRaises(FileNotFoundError):
            server.resolve_tls_config({"LE_HTTPS_CERT": "missing-cert.pem", "LE_HTTPS_KEY": "missing-key.pem"})

    def test_existing_pair_is_resolved(self):
        with tempfile.TemporaryDirectory() as tmp:
            cert = Path(tmp) / "cert.pem"
            key = Path(tmp) / "key.pem"
            cert.write_text("test certificate")
            key.write_text("test private key")
            self.assertEqual(server.resolve_tls_config({"LE_HTTPS_CERT": str(cert), "LE_HTTPS_KEY": str(key)}), (str(cert), str(key)))

    def test_tls_server_wraps_socket(self):
        openssl = shutil.which("openssl")
        if not openssl:
            self.skipTest("OpenSSL is not installed")
        with tempfile.TemporaryDirectory() as tmp:
            cert = Path(tmp) / "server-cert.pem"
            key = Path(tmp) / "server-key.pem"
            subprocess.run([
                openssl, "req", "-x509", "-newkey", "rsa:2048", "-nodes",
                "-keyout", str(key), "-out", str(cert), "-subj", "/CN=localhost", "-days", "1"
            ], check=True, capture_output=True, text=True)
            instance = server.create_server(
                host="127.0.0.1", start_port=0, attempts=1,
                certfile=str(cert), keyfile=str(key)
            )
            try:
                self.assertIsInstance(instance.socket, ssl.SSLSocket)
            finally:
                instance.server_close()

    def test_plain_http_server_still_starts(self):
        instance = server.create_server(host="127.0.0.1", start_port=0, attempts=1, certfile=None, keyfile=None)
        try:
            self.assertGreater(instance.server_address[1], 0)
        finally:
            instance.server_close()

if __name__ == "__main__":
    unittest.main()
