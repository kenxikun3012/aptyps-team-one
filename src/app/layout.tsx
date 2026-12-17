import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-myanmar";
import "./globals.css";
import "./atu.css";

export const metadata: Metadata = {
  title: "Atu Hlan — Learn from her. Grow with her.",
  description: "Learn practical skills, share your work and meet other women building their careers.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" data-scroll-behavior="smooth">
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Apply the saved palette before first paint, including on a hard reload. */}
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            const theme = localStorage.getItem('atu-theme');
            if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
          } catch {}
        ` }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
