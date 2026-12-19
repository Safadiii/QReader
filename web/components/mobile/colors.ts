/** Car colours the customer can pick, so staff spot the car at a glance. */
export const CAR_COLORS = [
  { key: "white", hex: "#f5f5f2", tr: "Beyaz", en: "White", ar: "أبيض" },
  { key: "black", hex: "#17171a", tr: "Siyah", en: "Black", ar: "أسود" },
  { key: "grey", hex: "#8a8d91", tr: "Gri", en: "Grey", ar: "رمادي" },
  { key: "silver", hex: "#c9ccd1", tr: "Gümüş", en: "Silver", ar: "فضي" },
  { key: "red", hex: "#d1342b", tr: "Kırmızı", en: "Red", ar: "أحمر" },
  { key: "blue", hex: "#2858b8", tr: "Mavi", en: "Blue", ar: "أزرق" },
  { key: "green", hex: "#2f7d4f", tr: "Yeşil", en: "Green", ar: "أخضر" },
  { key: "yellow", hex: "#f0c22e", tr: "Sarı", en: "Yellow", ar: "أصفر" },
  { key: "orange", hex: "#e4772e", tr: "Turuncu", en: "Orange", ar: "برتقالي" },
  { key: "brown", hex: "#7a5236", tr: "Kahverengi", en: "Brown", ar: "بني" },
] as const;

export const colorOf = (key: string | null | undefined) => CAR_COLORS.find((c) => c.key === key) ?? null;
