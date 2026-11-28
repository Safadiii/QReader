/** The ALO/CUP letterforms from the brand kit, as filled paths (no font needed). */
const L = {
  A: "M0 240 87 0H191L280 240H184L176 216H99L90 240Z M127 142H153L140 96Z",
  L: "M0 0H91V151H190V240H0Z",
  O: "M140-4C52-4 0 29 0 120S52 244 140 244 280 211 280 120 228-4 140-4Z",
  C: "M265 45C237 14 199-4 145-4 57-4 0 44 0 120S57 244 145 244C198 244 238 225 265 194L201 145C188 160 174 168 153 168 126 168 108 148 108 120S126 72 153 72C174 72 188 80 201 95Z",
  U: "M0 0H92V136C92 157 101 168 120 168S148 157 148 136V0H240V137C240 205 194 244 120 244S0 205 0 137Z",
  P: "M0 0H115C192 0 232 37 232 88S192 174 115 174H90V240H0Z",
};

/** "ALOCUP" in one line. Colour comes from `currentColor`. */
export function AlocupMark({ className, title = "alocup" }: { className?: string; title?: string }) {
  return (
    <svg className={className} viewBox="0 0 1572 252" role="img" aria-label={title} fill="currentColor">
      <path fillRule="evenodd" transform="translate(0 4)" d={L.A} />
      <path transform="translate(294 4)" d={L.L} />
      <path transform="translate(498 4)" d={L.O} />
      <path transform="translate(792 4)" d={L.C} />
      <path transform="translate(1086 4)" d={L.U} />
      <path transform="translate(1340 4)" d={L.P} />
    </svg>
  );
}

/** "ALO / CUP" stacked, for square spots like the collapsed sidebar. */
export function AlocupStack({ className, title = "alocup" }: { className?: string; title?: string }) {
  return (
    <svg className={className} viewBox="0 -4 780 540" role="img" aria-label={title} fill="currentColor">
      <path fillRule="evenodd" transform="translate(0 4)" d={L.A} />
      <path transform="translate(294 4)" d={L.L} />
      <path transform="translate(498 4)" d={L.O} />
      <path transform="translate(0 290)" d={L.C} />
      <path transform="translate(294 290)" d={L.U} />
      <path transform="translate(548 290)" d={L.P} />
    </svg>
  );
}
