/** The store's settings as the backend returns them (also sent to the customer's phone). */
export type Language = "tr" | "en";
export const isCustomerLanguage = (value: unknown): value is Language =>
  value === "tr" || value === "en";
export type AlertSound = "pager" | "marimba" | "crystal" | "classic";
export type ThemeName = "alocup" | "graphite" | "amber" | "espresso" | "ocean" | "forest" | "plum" | "wine" | "paper" | "bubblegum" | "citrus" | "poolside" | "retro" | "cosmic" | "mistletoe" | "gingerbread";
export type LinkKind = "menu" | "instagram" | "tiktok" | "snapchat" | "x" | "website" | "map";
export type AssetKind = "logo" | "background" | "banner";

export type Design = {
  store_id: string;
  name: string;
  default_language: Language;
  alert_sound: AlertSound;
  alert_title_tr: string | null;
  alert_text_tr: string | null;
  alert_title_en: string | null;
  alert_text_en: string | null;
  ask_rating: boolean;
  google_min_stars: number;
  google_review_url: string | null;
  theme: ThemeName;
  /** Optional for compatibility with older settings and preview payloads. */
  background_color?: string | null;
  /** Legacy accent field: kept for API compatibility. The editor saves both colours together. */
  brand_color: string | null;
  card_color: string | null;
  number_color: string | null;
  /** Missing on older stores means the animated Alo mascot is visible. */
  show_animated_logo?: boolean;
  links: Partial<Record<LinkKind, string>>;
  banner_url: string | null;
  assets: Partial<Record<AssetKind, string>>;
};

type Palette = { label: string; bg: string; ink: string; muted: string; card: string; number: string; accent: string; onAccent?: string };

export const THEMES: Record<ThemeName, Palette> = {
  alocup: { label: "alocup", bg: "#421d2c", ink: "#c5e2f0", muted: "#a3bccb", card: "#c5e2f0", number: "#421d2c", accent: "#c5e2f0", onAccent: "#421d2c" },
  graphite: { label: "Electric Lime", bg: "#151719", ink: "#f1f5e9", muted: "#b4c1aa", card: "#262b28", number: "#d9ff52", accent: "#d9ff52", onAccent: "#0a0b0d" },
  amber: { label: "Golden Hour", bg: "#ffce75", ink: "#58250e", muted: "#71300e", card: "#fff2cb", number: "#71300e", accent: "#71300e", onAccent: "#ffffff" },
  espresso: { label: "Mocha Club", bg: "#302019", ink: "#fff1da", muted: "#d5bca8", card: "#503529", number: "#ffe0ae", accent: "#ffe0ae", onAccent: "#0a0b0d" },
  ocean: { label: "Blue Lagoon", bg: "#a8e7f0", ink: "#06405d", muted: "#22546b", card: "#e7faff", number: "#064e75", accent: "#064e75", onAccent: "#ffffff" },
  forest: { label: "Matcha Latte", bg: "#d6e7b4", ink: "#273e20", muted: "#46612f", card: "#fff8df", number: "#30531d", accent: "#30531d", onAccent: "#ffffff" },
  plum: { label: "Lavender Haze", bg: "#d9c7fa", ink: "#402064", muted: "#624181", card: "#f8e8ff", number: "#57228a", accent: "#57228a", onAccent: "#ffffff" },
  wine: { label: "Cherry Cola", bg: "#451522", ink: "#fff0e9", muted: "#e8b9c2", card: "#701e37", number: "#ffd1b8", accent: "#ffd1b8", onAccent: "#0a0b0d" },
  paper: { label: "Sunday Paper", bg: "#f1e9d7", ink: "#252b37", muted: "#5e625d", card: "#fffdf6", number: "#252b37", accent: "#252b37", onAccent: "#ffffff" },
  bubblegum: { label: "Bubblegum Pop", bg: "#ffc3da", ink: "#70123e", muted: "#86194d", card: "#fff0f7", number: "#9a1458", accent: "#9a1458", onAccent: "#ffffff" },
  citrus: { label: "Lemon Zing", bg: "#f7f86c", ink: "#303d0c", muted: "#4b5a1d", card: "#fffde1", number: "#3a510b", accent: "#3a510b", onAccent: "#ffffff" },
  poolside: { label: "Poolside", bg: "#91e3ca", ink: "#00443e", muted: "#245b50", card: "#fff2d8", number: "#005c57", accent: "#005c57", onAccent: "#ffffff" },
  retro: { label: "Retro Diner", bg: "#f7b9a2", ink: "#76251d", muted: "#84382d", card: "#fff4db", number: "#92261c", accent: "#92261c", onAccent: "#ffffff" },
  cosmic: { label: "Cosmic Grape", bg: "#201342", ink: "#f9edff", muted: "#cbb8e7", card: "#3b256b", number: "#e8c5ff", accent: "#e8c5ff", onAccent: "#0a0b0d" },
  mistletoe: { label: "Christmas Special", bg: "#0c3509", ink: "#189414", muted: "#189414", card: "#fff3dc", number: "#941212", accent: "#941212", onAccent: "#ffffff" },
  gingerbread: { label: "Gingerbread House", bg: "#e5b58b", ink: "#512711", muted: "#693b26", card: "#fff0d4", number: "#74381e", accent: "#74381e", onAccent: "#ffffff" },
};

export const LINK_KINDS: { kind: LinkKind; label: string; placeholder: string }[] = [
  { kind: "menu", label: "Menü · Menu", placeholder: "https://…" },
  { kind: "instagram", label: "Instagram", placeholder: "https://instagram.com/…" },
  { kind: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@…" },
  { kind: "snapchat", label: "Snapchat", placeholder: "https://snapchat.com/add/…" },
  { kind: "x", label: "X", placeholder: "https://x.com/…" },
  { kind: "website", label: "Web sitesi · Website", placeholder: "https://…" },
  { kind: "map", label: "Harita · Map", placeholder: "https://maps.google.com/…" },
];

/** Black or white, whichever reads better on `hex`. */
export function readableOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#0a0b0d" : "#ffffff";
}

/** Relative luminance for the page's foreground contrast on a custom background. */
function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** The theme with the store's own colours laid over it. */
export function designColors(design: Pick<Design, "theme" | "brand_color" | "card_color" | "number_color" | "background_color">) {
  const theme = THEMES[design.theme] ?? THEMES.alocup;
  // Prefer the existing receipt text colour when old settings have different overrides.
  const shared = design.number_color ?? design.brand_color ?? theme.number;
  const accent = shared;
  const bg = design.background_color && /^#[0-9a-f]{6}$/i.test(design.background_color)
    ? design.background_color : theme.bg;
  // Preserve the theme's own text colours unless a custom background makes them unreadable.
  const customBackground = bg.toLowerCase() !== theme.bg.toLowerCase();
  const fallbackInk = contrastRatio(bg, "#000000") >= contrastRatio(bg, "#ffffff")
    ? "#000000" : "#ffffff";
  const ink = customBackground && contrastRatio(bg, theme.ink) < 4.5 ? fallbackInk : theme.ink;
  const muted = customBackground && contrastRatio(bg, theme.muted) < 4.5 ? ink : theme.muted;
  return {
    ...theme,
    bg,
    ink,
    muted,
    card: design.card_color ?? theme.card,
    number: shared,
    accent,
    onAccent: readableOn(accent),
  };
}

/** A shared colour should remain readable on both the receipt and the page. */
export function hasLowSharedColourContrast(colors: Pick<Palette, "number" | "card" | "bg">) {
  return contrastRatio(colors.number, colors.card) < 4.5 || contrastRatio(colors.number, colors.bg) < 3;
}

/** CSS variables for the order page (see track.css). */
export function designStyle(design: Design): React.CSSProperties {
  const c = designColors(design);
  return {
    "--bg": c.bg,
    "--ink": c.ink,
    "--muted": c.muted,
    "--paper": c.card,
    "--paper-ink": c.number,
    "--ok": c.accent,
    "--on-ok": c.onAccent,
  } as React.CSSProperties;
}

export function assetUrl(design: Design, kind: AssetKind) {
  const version = design.assets[kind];
  return version ? `/api/assets/${design.store_id}/${kind}?v=${version}` : null;
}

/** Fills {number} and {venue} in the store's own alert text. */
export function fillTemplate(text: string, number: number, venue: string) {
  return text.replaceAll("{number}", String(number)).replaceAll("{venue}", venue);
}
