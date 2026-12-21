import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Panel · Café René", template: "%s · Panel Café René" },
  robots: { index: false, follow: false, nocache: true },
  icons: { icon: "/icon.png" },
};

export const viewport: Viewport = { themeColor: "#2a3122", width: "device-width", initialScale: 1 };

// Admin pages always render with fresh data for the logged-in user.
export const dynamic = "force-dynamic";

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="es" className={fontVariables}>
      <body className="min-h-dvh bg-cream-100 font-sans text-espresso-900 antialiased">{children}</body>
    </html>
  );
}
