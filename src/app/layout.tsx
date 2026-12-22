import type { Metadata, Viewport } from "next";
import "./globals.css";
import PwaRegister from "@/components/pwa-register";
import CompanyBrandBar from "@/components/company-brand-bar";
export const metadata: Metadata = { title: "SWP-STRADE | Smart Trade Management", description: "منصة إدارة المبيعات والمخزون والحسابات", manifest: "/manifest.webmanifest", icons: { icon: "/icon.svg" } };
export const viewport: Viewport = { themeColor: "#10243a", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body><PwaRegister /><CompanyBrandBar />{children}</body></html>;
}
