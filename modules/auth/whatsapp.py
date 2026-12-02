"""
Sends a sign-in code on WhatsApp through Meta's WhatsApp Business Platform (Cloud API).

Everything about the sending number lives in the environment, so moving to another number later is
a settings change, not a code change:

  WHATSAPP_ACCESS_TOKEN     a permanent system-user token with whatsapp_business_messaging
  WHATSAPP_PHONE_NUMBER_ID  the id of the sending number (not the number itself)
  WHATSAPP_OTP_TEMPLATE     the approved "Authentication" template (default: login_code)
  WHATSAPP_OTP_LANG         the template's language code (default: en)

Without a token and number id nothing is sent. Outside production the code is printed in the server
log, so sign-in can be tried locally. In production (ALOCUP_ENV=production) it fails closed instead.
"""

import os

import httpx
from fastapi import HTTPException

GRAPH = "https://graph.facebook.com/v21.0"


def configured() -> bool:
    return bool(os.getenv("WHATSAPP_ACCESS_TOKEN") and os.getenv("WHATSAPP_PHONE_NUMBER_ID"))


def send_code(phone: str, code: str) -> None:
    """phone is '+9665...'. Raises 503 when the code could not be sent."""
    if not configured():
        if os.getenv("ALOCUP_ENV", "").lower() == "production":
            raise HTTPException(status_code=503, detail="WhatsApp sign-in is not set up")
        print(f"[dev] WhatsApp sign-in code for {phone}: {code}")
        return

    template = os.getenv("WHATSAPP_OTP_TEMPLATE", "login_code")
    body = {
        "messaging_product": "whatsapp",
        "to": phone.lstrip("+"),
        "type": "template",
        "template": {
            "name": template,
            "language": {"code": os.getenv("WHATSAPP_OTP_LANG", "en")},
            "components": [
                {"type": "body", "parameters": [{"type": "text", "text": code}]},
                # Authentication templates carry the code again on their copy-code button.
                {"type": "button", "sub_type": "url", "index": "0", "parameters": [{"type": "text", "text": code}]},
            ],
        },
    }
    try:
        res = httpx.post(
            f"{GRAPH}/{os.environ['WHATSAPP_PHONE_NUMBER_ID']}/messages",
            headers={"Authorization": f"Bearer {os.environ['WHATSAPP_ACCESS_TOKEN']}"},
            json=body,
            timeout=10,
        )
    except httpx.HTTPError:
        raise HTTPException(status_code=503, detail="WhatsApp is unreachable") from None
    if res.status_code >= 400:
        # Never print the token; Meta's error text is enough to debug a bad template or number id.
        print(f"WhatsApp send failed ({res.status_code}): {res.text[:300]}")
        raise HTTPException(status_code=503, detail="Could not send the WhatsApp code")
