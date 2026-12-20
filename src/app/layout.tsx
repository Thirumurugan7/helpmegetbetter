import type { Metadata, Viewport } from "next";
import "@fontsource/bricolage-grotesque/latin-400.css";
import "@fontsource/bricolage-grotesque/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "help me get better",
  description: "Ask friends how you can get better. It's anonymous.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f3ee",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
