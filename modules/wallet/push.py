"""Tells an iPhone its Apple Wallet pass changed. Apple's push for passes carries no content: the phone
wakes up, asks our web service what changed, and downloads the new pass.

Needs the same Pass Type ID certificate that signs the pass (set on this server too):
APPLE_WALLET_PASS_TYPE_ID, APPLE_WALLET_CERT, APPLE_WALLET_KEY. PEM text, or the same base64-encoded."""

import base64
import os
import tempfile

import httpx

HOST = "https://api.push.apple.com"
_files: tuple[str, str] | None = None


def _env(name: str) -> str:
    return os.getenv(name, "").strip()


def _pem(value: str) -> str:
    if "-----BEGIN" in value:
        return value.replace("\\n", "\n")
    return base64.b64decode(value).decode()


def configured() -> bool:
    return all(_env(n) for n in ("APPLE_WALLET_PASS_TYPE_ID", "APPLE_WALLET_CERT", "APPLE_WALLET_KEY"))


def _cert_files() -> tuple[str, str]:
    """TLS wants files. They are written once, readable only by this process."""
    global _files
    if _files and all(os.path.exists(f) for f in _files):
        return _files
    paths = []
    for name in ("APPLE_WALLET_CERT", "APPLE_WALLET_KEY"):
        fd, path = tempfile.mkstemp(suffix=".pem")
        with os.fdopen(fd, "w") as handle:
            handle.write(_pem(_env(name)))
        paths.append(path)
    _files = (paths[0], paths[1])
    return _files


def push(tokens: list[str], *, strict: bool = False) -> list[str]:
    """Sends the empty push to each token. Returns the tokens Apple says are gone for good."""
    if not tokens or not configured():
        return []
    gone: list[str] = []
    host = _env("APNS_WALLET_HOST") or HOST  # the override lets tests use a stand-in server
    try:
        cert = _cert_files()
        with httpx.Client(http2=True, cert=(cert[0], cert[1], _env("APPLE_WALLET_KEY_PASSPHRASE") or None), timeout=10) as client:
            for token in tokens:
                response = client.post(
                    f"{host}/3/device/{token}",
                    content=b"{}",
                    headers={"apns-topic": _env("APPLE_WALLET_PASS_TYPE_ID")},
                )
                print(f"wallet push: APNs {response.status_code} {response.text[:80]}")
                if response.status_code == 410 or (
                    response.status_code == 400 and "BadDeviceToken" in response.text
                ):
                    gone.append(token)
                elif strict and not response.is_success:
                    raise RuntimeError("Apple rejected update")
    except Exception as exc:  # a failed push must never break the order that caused it
        if strict:
            raise
        print("wallet push failed")
    return gone
