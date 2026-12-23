import type { Metadata } from "next";
import "./globals.css";
import ImmersiveShell from "@/components/immersive-shell";

export const metadata: Metadata = {
  title: "12-N · Our Memories",
  description: "A private collection of memories from Class 12-N, 2026–2027.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><ImmersiveShell>{children}</ImmersiveShell></body></html>;
}
