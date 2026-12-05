import type { Metadata } from "next";
import { Manrope, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/components/MotionProvider";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "AvtoMaster UZ — Автосервис в Ташкенте | Прайс в сумах и онлайн-запись",
  description:
    "Ремонт, диагностика и плановое ТО автомобилей в Ташкенте. Честные цены в узбекских сумах, онлайн-калькулятор, AI-консультант и быстрая запись.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${manrope.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
