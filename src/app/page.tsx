import { AutoServiceLanding } from "@/components/AutoServiceLanding";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { DEFAULT_SERVICES, DEFAULT_SITE_CONTENT } from "@/lib/default-data";

export default function HomePage() {
  return (
    <>
      <AutoServiceLanding
        content={DEFAULT_SITE_CONTENT}
        services={DEFAULT_SERVICES}
      />
      <AiAssistantWidget />
    </>
  );
}
