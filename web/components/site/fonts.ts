import { Geist, Geist_Mono } from "next/font/google";

// latin-ext carries the Turkish letters (ş, ğ, ı, İ).
const sans = Geist({ subsets: ["latin", "latin-ext"], variable: "--mk-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin", "latin-ext"], variable: "--mk-mono", display: "swap" });

export const siteFonts = `${sans.variable} ${mono.variable}`;
