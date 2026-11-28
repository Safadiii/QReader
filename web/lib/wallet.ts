import "server-only";
import { createSign } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * The guest's stamp card as an Apple Wallet pass or a Google Wallet pass.
 *
 * Both are off until their keys are in the environment (see .env.example):
 *  - Apple:  APPLE_WALLET_PASS_TYPE_ID, APPLE_WALLET_TEAM_ID, APPLE_WALLET_CERT, APPLE_WALLET_KEY,
 *            APPLE_WALLET_WWDR, optional APPLE_WALLET_KEY_PASSPHRASE. PEM text, or the same base64-encoded.
 *  - Google: GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_SA_EMAIL, GOOGLE_WALLET_SA_KEY (the service
 *            account's private key, PEM).
 *
 * The pass carries the card code as a QR, so the cashier scans it like the card on the order page.
 * It is a snapshot: tapping "Add to Wallet" again later refreshes the stamps (live push is not wired yet).
 */

export type WalletCard = {
  storeId: string;
  storeName: string;
  code: string;
  stamps: number;
  goal: number;
  rewardName: string;
  rewardReady: boolean;
  lang: "tr" | "en";
};

const INK = { hex: "#421d2c", rgb: "rgb(66, 29, 44)" };
const PAPER = { hex: "#c5e2f0", rgb: "rgb(197, 226, 240)" };
const LABEL = "rgb(160, 196, 214)";

const env = (k: string) => process.env[k]?.trim() || "";
/** Accepts PEM as-is, PEM with literal "\n", or base64 of the PEM (handy for one-line env vars). */
function pem(value: string) {
  if (!value) return "";
  if (value.includes("-----BEGIN")) return value.replace(/\\n/g, "\n");
  return Buffer.from(value, "base64").toString("utf8");
}

const prettyCode = (code: string) => (code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);

function words(card: WalletCard) {
  const tr = card.lang === "tr";
  const left = Math.max(card.goal - card.stamps, 0);
  return {
    stamps: tr ? "DAMGA" : "STAMPS",
    reward: card.rewardName,
    status: card.rewardReady
      ? tr ? "Hazır! Kasada gösterin" : "Ready! Show it at the till"
      : tr ? `${left} damga kaldı` : `${left} more to go`,
    cafe: tr ? "KAFE" : "CAFÉ",
    code: tr ? "KART KODU" : "CARD CODE",
    how: tr ? "Nasıl çalışır" : "How it works",
    howText: tr
      ? `Her siparişte bir damga. ${card.goal} damgada ${card.rewardName} bizden. Kasada bu kartı okutun.`
      : `One stamp with every order. At ${card.goal} stamps, ${card.rewardName} is on us. Show this card at the till.`,
  };
}

/* ------------------------------------------------------------------ Apple */

export const appleWalletReady = () =>
  !!(env("APPLE_WALLET_PASS_TYPE_ID") && env("APPLE_WALLET_TEAM_ID") && env("APPLE_WALLET_CERT") && env("APPLE_WALLET_KEY") && env("APPLE_WALLET_WWDR"));

const ASSETS = path.join(process.cwd(), "public", "alocup", "wallet");
let images: Record<string, Buffer> | null = null;
async function passImages() {
  if (images) return images;
  const names = ["icon.png", "icon@2x.png", "icon@3x.png", "logo.png", "logo@2x.png", "logo@3x.png"];
  const files = await Promise.all(names.map((n) => readFile(path.join(ASSETS, n))));
  images = Object.fromEntries(names.map((n, i) => [n, files[i]]));
  return images;
}

/** A strip of cups across the card: filled for each stamp, a gift for the free one. */
async function stampStrip(card: WalletCard, scale: number): Promise<Buffer | null> {
  try {
    const sharp = (await import("sharp")).default;
    const W = 375 * scale;
    const H = 123 * scale;
    const n = Math.min(card.goal, 12);
    const gap = 8 * scale;
    const size = Math.min((W - 32 * scale - gap * (n - 1)) / n, H - 40 * scale);
    const x0 = (W - (size * n + gap * (n - 1))) / 2;
    const y = (H - size) / 2;
    const cup = (cx: number, cy: number, s: number, fill: string) =>
      `<path transform="translate(${cx - s / 2} ${cy - s / 2}) scale(${s / 32})" fill="${fill}" d="M7 6h18l-1 3H8zM9 10h14l-2 16H11z"/>`;
    let dots = "";
    for (let i = 0; i < n; i++) {
      const cx = x0 + i * (size + gap) + size / 2;
      const cy = y + size / 2;
      const on = i < card.stamps;
      dots += on
        ? `<circle cx="${cx}" cy="${cy}" r="${size / 2}" fill="${PAPER.hex}"/>${cup(cx, cy, size * 0.62, INK.hex)}`
        : `<circle cx="${cx}" cy="${cy}" r="${size / 2 - scale}" fill="none" stroke="${PAPER.hex}" stroke-opacity=".55" stroke-width="${1.5 * scale}" stroke-dasharray="${3 * scale} ${3 * scale}"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${INK.hex}"/>${dots}</svg>`;
    return await sharp(Buffer.from(svg)).png().toBuffer();
  } catch {
    return null; // no image library on this host: the pass still works without the strip
  }
}

export async function applePass(card: WalletCard): Promise<Buffer> {
  const { PKPass } = await import("passkit-generator");
  const w = words(card);
  const files = { ...(await passImages()) };
  const [strip, strip2x] = await Promise.all([stampStrip(card, 1), stampStrip(card, 2)]);
  if (strip && strip2x) {
    files["strip.png"] = strip;
    files["strip@2x.png"] = strip2x;
  }

  const pass = new PKPass(
    files,
    {
      wwdr: pem(env("APPLE_WALLET_WWDR")),
      signerCert: pem(env("APPLE_WALLET_CERT")),
      signerKey: pem(env("APPLE_WALLET_KEY")),
      signerKeyPassphrase: env("APPLE_WALLET_KEY_PASSPHRASE") || undefined,
    },
    {
      formatVersion: 1,
      passTypeIdentifier: env("APPLE_WALLET_PASS_TYPE_ID"),
      teamIdentifier: env("APPLE_WALLET_TEAM_ID"),
      serialNumber: `${card.storeId}-${card.code}`,
      organizationName: "alocup",
      description: `${card.storeName} · alocup`,
      logoText: card.storeName,
      backgroundColor: INK.rgb,
      foregroundColor: PAPER.rgb,
      labelColor: LABEL,
      sharingProhibited: true,
    },
  );
  pass.type = "storeCard";
  pass.headerFields.push({ key: "stamps", label: w.stamps, value: `${Math.min(card.stamps, card.goal)}/${card.goal}` });
  pass.secondaryFields.push({ key: "reward", label: w.reward, value: w.status });
  pass.auxiliaryFields.push({ key: "cafe", label: w.cafe, value: card.storeName }, { key: "code", label: w.code, value: prettyCode(card.code) });
  pass.backFields.push({ key: "how", label: w.how, value: w.howText });
  pass.setBarcodes({ format: "PKBarcodeFormatQR", message: card.code, messageEncoding: "iso-8859-1", altText: prettyCode(card.code) });
  return pass.getAsBuffer();
}

/* ----------------------------------------------------------------- Google */

export const googleWalletReady = () => !!(env("GOOGLE_WALLET_ISSUER_ID") && env("GOOGLE_WALLET_SA_EMAIL") && env("GOOGLE_WALLET_SA_KEY"));

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");
function signJwt(claims: object) {
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(claims));
  const sig = createSign("RSA-SHA256").update(`${head}.${body}`).sign(pem(env("GOOGLE_WALLET_SA_KEY")));
  return `${head}.${body}.${b64url(sig)}`;
}
/** Google ids allow letters, digits, ".", "_" and "-". */
const gid = (s: string) => s.replace(/[^\w.-]/g, "_");

function googleObjects(card: WalletCard, origin: string) {
  const issuer = env("GOOGLE_WALLET_ISSUER_ID");
  const w = words(card);
  const classId = `${issuer}.${gid(`alocup-${card.storeId}`)}`;
  const loyaltyClass = {
    id: classId,
    issuerName: "alocup",
    programName: card.storeName,
    programLogo: { sourceUri: { uri: `${origin}/alocup/wallet/google-logo.png` } },
    hexBackgroundColor: INK.hex,
    reviewStatus: "UNDER_REVIEW",
  };
  const loyaltyObject = {
    id: `${issuer}.${gid(`${card.storeId}-${card.code}`)}`,
    classId,
    state: "ACTIVE",
    accountId: prettyCode(card.code),
    accountName: card.storeName,
    loyaltyPoints: { label: w.stamps, balance: { string: `${Math.min(card.stamps, card.goal)}/${card.goal}` } },
    secondaryLoyaltyPoints: { label: w.reward, balance: { string: w.status } },
    barcode: { type: "QR_CODE", value: card.code, alternateText: prettyCode(card.code) },
    textModulesData: [{ id: "how", header: w.how, body: w.howText }],
  };
  return { loyaltyClass, loyaltyObject };
}

/** Updates the object if this guest saved it before, so re-adding shows today's stamps. Best effort. */
async function refreshGoogleObject(object: { id: string }) {
  try {
    const now = Math.floor(Date.now() / 1000);
    const assertion = signJwt({
      iss: env("GOOGLE_WALLET_SA_EMAIL"),
      scope: "https://www.googleapis.com/auth/wallet_object.issuer",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 600,
    });
    const tok = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
      signal: AbortSignal.timeout(4000),
    }).then((r) => (r.ok ? r.json() : null));
    if (!tok?.access_token) return;
    await fetch(`https://walletobjects.googleapis.com/walletobjects/v1/loyaltyObject/${encodeURIComponent(object.id)}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tok.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify(object),
      signal: AbortSignal.timeout(4000),
    }); // 404 the first time: the save link below creates it
  } catch {
    /* the save link still works */
  }
}

/** The "Save to Google Wallet" address for this card. */
export async function googleSaveUrl(card: WalletCard, origin: string) {
  const { loyaltyClass, loyaltyObject } = googleObjects(card, origin);
  await refreshGoogleObject(loyaltyObject);
  const jwt = signJwt({
    iss: env("GOOGLE_WALLET_SA_EMAIL"),
    aud: "google",
    typ: "savetowallet",
    iat: Math.floor(Date.now() / 1000),
    origins: [origin],
    payload: { loyaltyClasses: [loyaltyClass], loyaltyObjects: [loyaltyObject] },
  });
  return `https://pay.google.com/gp/v/save/${jwt}`;
}
