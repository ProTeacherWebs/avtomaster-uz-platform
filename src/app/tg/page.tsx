import Script from "next/script";
import { getPublicSiteData } from "@/lib/site-data";
import { TelegramMiniApp } from "@/components/TelegramMiniApp";

export const dynamic = "force-dynamic";

export default async function TelegramMiniAppPage() {
  const { content, services } = await getPublicSiteData();

  return (
    <>
      <Script
        src="https://telegram.org/js/telegram-web-app.js"
        strategy="afterInteractive"
      />
      <TelegramMiniApp content={content} services={services} />
    </>
  );
}
