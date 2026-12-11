import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Discipline Fire — Трекер привычек",
  description:
    "Минималистичный Telegram Mini App трекер привычек, ударного режима и дуэлей дисциплины.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0e0e10",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning className="dark h-full antialiased">
      <head>
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className="min-h-dvh bg-[#0e0e10] font-sans text-zinc-100 selection:bg-orange-500/30 selection:text-orange-100">
        {children}
      </body>
    </html>
  );
}
