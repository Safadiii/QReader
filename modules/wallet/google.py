"""Google Wallet loyalty cards. Only the API holds the service account key."""
import os
import re
import time
from functools import lru_cache
from urllib.parse import urlsplit

import httpx
import jwt
from cryptography.hazmat.primitives.serialization import load_pem_private_key
from cryptography.hazmat.primitives.asymmetric.rsa import RSAPrivateKey

BASE = "https://walletobjects.googleapis.com/walletobjects/v1"
TOKEN = "https://oauth2.googleapis.com/token"
SCOPE = "https://www.googleapis.com/auth/wallet_object.issuer"


@lru_cache(maxsize=1)
def credentials():
    issuer = os.getenv("GOOGLE_WALLET_ISSUER_ID","").strip()
    email = os.getenv("GOOGLE_WALLET_SA_EMAIL","").strip()
    key = os.getenv("GOOGLE_WALLET_SA_KEY","").strip().replace("\\n","\n")
    if not re.fullmatch(r"[0-9]{6,30}",issuer) or not email.endswith(".iam.gserviceaccount.com"):
        return None
    try:
        private = load_pem_private_key(key.encode(), password=None)
    except (ValueError, TypeError):
        return None
    if not isinstance(private, RSAPrivateKey):
        return None
    return issuer,email,private


def google_ready():
    return credentials() is not None


def google_public():
    # A working service account may still be limited to Google's test accounts.
    return google_ready() and os.getenv("GOOGLE_WALLET_PUBLIC") == "1"


def origin():
    url = urlsplit(os.environ.get("TRACKING_BASE_URL",""))
    return "https://"+url.netloc if url.scheme=="https" and url.hostname else "https://alocup.com"


def auth():
    _, email, key = credentials()
    now = int(time.time())
    assertion = jwt.encode(dict(iss=email, aud=TOKEN, scope=SCOPE, iat=now, exp=now+600),
                           key, algorithm="RS256")
    token = httpx.post(TOKEN, data={"grant_type":"urn:ietf:params:oauth:grant-type:jwt-bearer",
                      "assertion":assertion},timeout=5).raise_for_status().json()["access_token"]
    return {"Authorization":"Bearer "+token}


def fields(state):
    tr = state["lang"] == "tr"
    tier = (["Bronz","Gümüş","Altın"] if tr else ["Bronze","Silver","Gold"])[state["tier"]]
    stamps = f"{state['stamps']}/{state['goal']}"
    balance = f"{state['points']} {'puan' if tr else 'pts'} · ₺{state['credit']/100:.2f}"
    return {
        "loyaltyPoints":{"label":"DAMGA" if tr else "STAMPS","balance":{"string":stamps}},
        "secondaryLoyaltyPoints":{"label":tier,"balance":{"string":balance}},
        "textModulesData":[{"id":"how","header":state["reward_name"],"body":stamps},
            {"id":"perks","header":"İkram" if tr else "Complimentary items","body":str(state["perks"])}],
    }


def google_refresh(serial, state, headers=None):
    issuer, _, _ = credentials()
    response = httpx.patch(f"{BASE}/loyaltyObject/{issuer}.{serial}",headers=headers or auth(),
                           timeout=5,json=fields(state))
    if response.status_code==404:
        return False
    response.raise_for_status()
    return True


def issue(state):
    issuer, email, key = credentials()
    headers = auth()
    store, code = state["store_id"],state["code"]
    serial = f"{store}-{code}"
    class_id = f"{issuer}.alocup-{store}"
    object_id = f"{issuer}.{serial}"
    site = origin()
    if not google_refresh(serial,state,headers):
        cls = httpx.get(f"{BASE}/loyaltyClass/{class_id}", headers=headers, timeout=5)
        if cls.status_code == 404:
            cls = httpx.post(f"{BASE}/loyaltyClass",headers=headers,timeout=5,json={
                "id":class_id,"issuerName":"Alocup","programName":state["store_name"],
                "programLogo":{"sourceUri":{"uri":site+"/alocup/wallet/google-logo.png"}},
                "hexBackgroundColor":"#421D2C","reviewStatus":"UNDER_REVIEW"})
            if cls.status_code != 409:
                cls.raise_for_status()
        else:
            cls.raise_for_status()
        formatted = code[:4]+"-"+code[4:]
        created = httpx.post(f"{BASE}/loyaltyObject",headers=headers,timeout=5,json={
            "id":object_id,"classId":class_id,"state":"ACTIVE","accountId":formatted,
            "barcode":{"type":"QR_CODE","value":code,"alternateText":formatted},
            "linksModuleData":{"uris":[{"id":"member","uri":site+"/club/"+store,
                "description":"Üyelik kartım" if state["lang"]=="tr" else "My membership"}]},
            **fields(state)})
        if created.status_code == 409:
            if not google_refresh(serial,state,headers):
                raise ValueError("Object unavailable")
        else:
            created.raise_for_status()
    now = int(time.time())
    token = jwt.encode(dict(iss=email,aud="google",typ="savetowallet",iat=now,exp=now+600,
                       origins=[urlsplit(site).hostname],payload={"loyaltyObjects":[{"id":object_id}]}),
                       key,algorithm="RS256")
    return "https://pay.google.com/gp/v/save/"+token
