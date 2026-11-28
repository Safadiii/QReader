import type { Metadata } from "next";
import { Anton, Archivo, Cairo, Space_Grotesk, Space_Mono } from "next/font/google";
import "./globals.css";

// latin-ext carries the Turkish letters (ş, ğ, ı, İ).
const body = Space_Grotesk({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
});

const display = Anton({
  variable: "--font-display",
  weight: "400",
  subsets: ["latin", "latin-ext"],
});

const mono = Space_Mono({
  variable: "--font-mono",
  weight: ["400", "700"],
  subsets: ["latin", "latin-ext"],
});

// The alocup display face (wide, heavy) and Arabic, for staff screens and guest pages alike.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

const arabic = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "800"],
});

export const metadata: Metadata = {
  title: "alocup",
  description: "Scan the code, sit down, and your phone rings when the order is ready.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${body.variable} ${display.variable} ${mono.variable} ${archivo.variable} ${arabic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
