import { ParallaxShowcase } from "@/components/ParallaxShowcase";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { getPublicSiteData } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { content, services } = await getPublicSiteData();

  return (
    <>
      <ParallaxShowcase content={content} services={services} />
      <AiAssistantWidget />
    </>
  );
}
