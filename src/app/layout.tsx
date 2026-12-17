import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "@fontsource-variable/noto-sans-myanmar";
import "./globals.css";
import "./atu.css";
import BestieWidget from "@/components/atu/bestie/bestie-widget";

export const metadata: Metadata = {
  manifest: "/offline/manifest.webmanifest",
  title: "Atu Hlun — Learn from her. Grow with her.",
  description: "Learn practical skills, share your work and meet other women building their careers.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}<BestieWidget /></body>
    </html>
  );
}
