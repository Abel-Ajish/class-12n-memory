import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "12-N · Our Memories",
  description: "A private collection of memories from Class 12-N, 2026–2027.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
