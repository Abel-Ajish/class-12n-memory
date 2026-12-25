import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { DM_Mono, DM_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import "./redesign.css";
import ImmersiveShell from "@/components/immersive-shell";

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});
const mono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});
const serif = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "12-N · Our Memories",
  description: "A private collection of memories from Class 12-N, 2026–2027.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1eee6" },
    { media: "(prefers-color-scheme: dark)", color: "#101411" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Reading request headers opts every route into per-request rendering so
  // Next.js can attach the fresh Proxy-generated CSP nonce to its scripts.
  await headers();

  return (
    <html lang="en" className={sans.variable + " " + mono.variable + " " + serif.variable} suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <ImmersiveShell>{children}</ImmersiveShell>
      </body>
    </html>
  );
}
