import { Fraunces, Geist, Geist_Mono } from "next/font/google";

// latin-ext carries the Turkish letters (ş, ğ, ı, İ).
const sans = Geist({ subsets: ["latin", "latin-ext"], variable: "--mk-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin", "latin-ext"], variable: "--mk-mono", display: "swap" });
// Headlines: a warm, slightly soft serif, the café half of the pairing. Geist stays for everything else.
const serif = Fraunces({ subsets: ["latin", "latin-ext"], variable: "--mk-serif", display: "swap", axes: ["opsz", "SOFT"] });

export const siteFonts = `${sans.variable} ${mono.variable} ${serif.variable}`;
