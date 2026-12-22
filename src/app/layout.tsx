import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "SWP-STRADE | Smart Trade Management", description: "منصة إدارة المبيعات والمخزون والحسابات", manifest: "/manifest.webmanifest" };
export const viewport: Viewport = { themeColor: "#10243a", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
