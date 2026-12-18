import "server-only";
import { createHmac, createSign, timingSafeEqual } from "node:crypto";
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
 * The Apple pass updates itself: it names our web service (app/api/wallet) and carries a token for it.
 * Apple's web service registers the phone, and when the stamps change the API sends the phone a push,
 * so the card on the lock screen and in Wallet shows the new count without the guest doing anything.
 */

export type WalletCard = {
  storeId: string;
  storeName: string;
  code: string;
  stamps: number;
  points?: number; credit?: number; tier?: number; perks?: number;
  pending?: number;
  goal: number;
  rewardName: string;
  rewardReady: boolean;
  lang: "tr" | "en";
};

export function walletBalance(s:Record<string,unknown>){
  return {points:Number(s.points)||0,credit:Number(s.credit)||0,tier:Number(s.tier)||0,perks:Number(s.perks)||0};
}
function balances(c:WalletCard){
 const tr=c.lang==="tr";
 return {tier:(tr?["Bronz","Gümüş","Altın"]:["Bronze","Silver","Gold"])[c.tier??0],
 value:(c.points??0)+(tr?" puan":" pts")+" · ₺"+((c.credit??0)/100).toFixed(2),
 perks:tr?"İkram":"Complimentary items"};
}
const INK = { hex: "#421d2c", rgb: "rgb(66, 29, 44)" };
/** The Apple card: Soft Sage, from the minimal design (marketing/apple-wallet/minimal-v1). */
const SAGE = { bg: "#DBE2D5", ink: "#263D35", label: "#4C6257", empty: "#BBC9B8" };
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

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
    rewardLabel: tr ? "ÖDÜL" : "REWARD",
    toGoLabel: card.rewardReady ? (tr ? "DURUM" : "STATUS") : tr ? "KALAN" : "TO GO",
    toGo: card.rewardReady ? (tr ? "Hazır" : "Ready") : tr ? `${left} damga` : `${left} stamp${left === 1 ? "" : "s"}`,
    cafe: tr ? "KAFE" : "CAFÉ",
    pending: tr ? "BEKLEYEN" : "PENDING",
    code: tr ? "KART KODU" : "CARD CODE",
    how: tr ? "Nasıl çalışır" : "How it works",
    contact: tr ? "İletişim" : "Contact",
    howText: tr
      ? `Her siparişte bir damga; sipariş teslim alınınca sayılır. ${card.goal} damgada ${card.rewardName} bizden. Kasada bu kartı okutun.`
      : `One stamp with every order, counted once you pick it up. At ${card.goal} stamps, ${card.rewardName} is on us. Show this card at the till.`,
  };
}

/* ------------------------------------------------------------------ Apple */

/** The pass's serial number: this store's card with this code. */
export const passSerial = (card: Pick<WalletCard, "storeId" | "code">) => `${card.storeId}-${card.code}`;

/** What Apple's web service must send back to prove a request comes from the phone holding this pass. */
export function passToken(serial: string) {
  const secret = env("SESSION_SECRET");
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return createHmac("sha256", secret).update(`apple-wallet:${serial}`).digest("hex");
}

/** Checks the "Authorization: ApplePass <token>" header Apple's web service calls carry. */
export function passTokenOk(request: Request, serial: string) {
  const sent = /^ApplePass (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? "";
  if (!sent || !env("SESSION_SECRET")) return false;
  const want = Buffer.from(passToken(serial));
  const got = Buffer.from(sent);
  return want.length === got.length && timingSafeEqual(want, got);
}

/* A link that carries the card. "Add to Wallet" opens in Safari, which has its own cookies, so it cannot
 * tell which card the guest is using in the app. The order page asks for this signed link instead: it names
 * the card (by its code) for a few hours and cannot be made up without the server's secret. */
const TICKET_HOURS = 6;

const ticketSig = (token: string, code: string, exp: number) =>
  createHmac("sha256", env("SESSION_SECRET")).update(`wallet-ticket:${token}:${code}:${exp}`).digest("hex");

export function walletTicket(token: string, code: string) {
  if (!env("SESSION_SECRET")) return "";
  const exp = Math.floor(Date.now() / 1000) + TICKET_HOURS * 3600;
  return `${code}.${exp}.${ticketSig(token, code, exp)}`;
}

/** The card code a ticket names for this order, or null if it is forged, for another order, or too old. */
export function ticketCode(ticket: string | null, token: string) {
  const [code, expText, sig] = (ticket ?? "").split(".");
  const exp = Number(expText);
  if (!code || !sig || !Number.isFinite(exp) || exp < Date.now() / 1000 || !env("SESSION_SECRET")) return null;
  const want = Buffer.from(ticketSig(token, code, exp));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) ? code : null;
}

/**
 * The public address of this site as the guest's phone sees it. Behind the host's proxy the request's own
 * URL is an internal http address, so go by the proxy's headers; on a deployed site it is always https.
 */
export function siteOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host")?.split(",")[0].trim() || request.headers.get("host") || url.host;
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const proto = forwarded || (process.env.NODE_ENV === "production" && !/^(localhost|127\.|\[::1\])/.test(host) ? "https" : url.protocol.replace(":", ""));
  return `${proto}://${host}`;
}

/** Apple needs https here; on a local http page the pass is simply not live. */
const webService = (origin: string) => (origin.startsWith("https://") ? `${origin}/api/wallet` : undefined);

export const appleWalletReady = () =>
  !!(env("APPLE_WALLET_PASS_TYPE_ID") && env("APPLE_WALLET_TEAM_ID") && env("APPLE_WALLET_CERT") && env("APPLE_WALLET_KEY") && env("APPLE_WALLET_WWDR"));

const ASSETS = path.join(process.cwd(), "public", "alocup", "wallet");
let images: Record<string, Buffer> | null = null;
async function passImages() {
  if (images) return images;
  // No logo image: the top-left of the card is the café's name (logoText). A café-specific logo can be added later.
  const names = ["icon.png", "icon@2x.png", "icon@3x.png"];
  const files = await Promise.all(names.map((n) => readFile(path.join(ASSETS, n))));
  images = Object.fromEntries(names.map((n, i) => [n, files[i]]));
  return images;
}

/** Stamps per line on the strip. More than this and the row runs out of the card's frame. */
const STAMPS_PER_ROW = 5;

/**
 * The stamp strip, 375 x 144 points: round stamps in rows of at most five (a checkmark when collected),
 * so a card with ten stamps is two rows, and a big goal just adds rows that shrink to fit.
 */
function stripSvg(card: WalletCard, scale: number) {
  const W = 375;
  const H = 144;
  const goal = Math.max(1, Math.min(card.goal, 30));
  const rows = Math.ceil(goal / STAMPS_PER_ROW);
  const pitchY = rows <= 2 ? 64 : 116 / rows;
  const r = rows <= 2 ? 21 : Math.min(21, pitchY / 2 - 3);
  const pitchX = 66.25;
  let dots = "";
  for (let i = 0; i < goal; i++) {
    const row = Math.floor(i / STAMPS_PER_ROW);
    const col = i % STAMPS_PER_ROW;
    const inRow = rows === 1 ? goal : STAMPS_PER_ROW; // a single short row is centred
    const cx = W / 2 + (col - (inRow - 1) / 2) * pitchX;
    const cy = H / 2 + (row - (rows - 1) / 2) * pitchY;
    const on = i < card.stamps;
    dots += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${on ? SAGE.ink : SAGE.empty}"/>`;
    if (on) {
      const k = r / 21;
      dots += `<path d="M${cx - 7 * k} ${cy}l${5 * k} ${5 * k} ${10 * k}-${11 * k}" fill="none" stroke="${SAGE.bg}" stroke-width="${2.6 * k}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * scale}" height="${H * scale}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${SAGE.bg}"/>${dots}</svg>`;
}

async function stampStrip(card: WalletCard, scale: number): Promise<Buffer | null> {
  try {
    const sharp = (await import("sharp")).default;
    return await sharp(Buffer.from(stripSvg(card, scale))).png().toBuffer();
  } catch {
    return null; // no image library on this host: the pass still works without the strip
  }
}

export async function applePass(card: WalletCard, origin = ""): Promise<Buffer> {
  const { PKPass } = await import("passkit-generator");
  const w = words(card);
  const files = { ...(await passImages()) };
  const [strip, strip2x, strip3x] = await Promise.all([stampStrip(card, 1), stampStrip(card, 2), stampStrip(card, 3)]);
  if (strip && strip2x && strip3x) {
    files["strip.png"] = strip;
    files["strip@2x.png"] = strip2x;
    files["strip@3x.png"] = strip3x;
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
      serialNumber: passSerial(card),
      webServiceURL: webService(origin),
      authenticationToken: webService(origin) ? passToken(passSerial(card)) : undefined,
      organizationName: "alocup",
      description: `${card.storeName} · alocup`,
      logoText: card.storeName,
      backgroundColor: rgb(SAGE.bg),
      foregroundColor: rgb(SAGE.ink),
      labelColor: rgb(SAGE.label),
      sharingProhibited: true,
    },
  );
  pass.type = "storeCard";
  // changeMessage: the lock-screen note when a push brings new stamps ("%@" is the new value).
  pass.headerFields.push({ key: "stamps", label: w.stamps, value: `${Math.min(card.stamps, card.goal)} / ${card.goal}`, changeMessage: `${w.stamps}: %@` });
  pass.secondaryFields.push(
    { key: "reward", label: w.rewardLabel, value: w.reward },
    { key: "remaining", label: w.toGoLabel, value: w.toGo, changeMessage: "%@" },
  );
  const club=balances(card);
  pass.auxiliaryFields.push({key:"balance",label:club.tier,value:club.value,changeMessage:"%@"});
  pass.backFields.push({key:"perks",label:club.perks,value:String(card.perks??0)});
  if (card.pending) pass.auxiliaryFields.push({ key: "pending", label: w.pending, value: `+${card.pending}`, changeMessage: `${w.pending}: %@` });
  pass.auxiliaryFields.push({ key: "code", label: w.code, value: prettyCode(card.code), textAlignment: "PKTextAlignmentRight" });
  pass.backFields.push({ key: "how", label: w.how, value: w.howText }, { key: "contact", label: w.contact, value: "alocup.com" });
  // The text under the QR code, centred at the bottom of the card.
  pass.setBarcodes({ format: "PKBarcodeFormatQR", message: card.code, messageEncoding: "iso-8859-1", altText: "Powered by Alocup" });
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
    secondaryLoyaltyPoints: { label: balances(card).tier, balance: { string: balances(card).value } },
    barcode: { type: "QR_CODE", value: card.code, alternateText: prettyCode(card.code) },
    textModulesData: [{ id: "how", header: w.how, body: w.howText },{id:"perks",header:balances(card).perks,body:String(card.perks??0)}],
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
