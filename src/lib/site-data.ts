import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { siteContent, services } from "@/db/schema";
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_SERVICES,
  type SiteContentMap,
  type ServiceItem,
} from "./default-data";

export async function getPublicSiteData(): Promise<{
  content: SiteContentMap;
  services: ServiceItem[];
}> {
  try {
    const db = getDb();
    const [contentRows, serviceRows] = await Promise.all([
      db.select().from(siteContent),
      db
        .select()
        .from(services)
        .where(eq(services.isActive, true))
        .orderBy(asc(services.sortOrder), asc(services.id)),
    ]);

    const content: SiteContentMap = { ...DEFAULT_SITE_CONTENT };
    for (const row of contentRows) {
      if (row.key in content) {
        content[row.key as keyof SiteContentMap] = row.value;
      }
    }

    const mappedServices: ServiceItem[] =
      serviceRows.length > 0
        ? serviceRows.map((s) => ({
            id: s.id,
            category: s.category,
            name: s.name,
            description: s.description,
            priceUzs: s.priceUzs,
            durationMin: s.durationMin,
            isActive: s.isActive,
            sortOrder: s.sortOrder,
          }))
        : DEFAULT_SERVICES;

    return { content, services: mappedServices };
  } catch (err) {
    console.error("Failed to load public site data from Neon:", err);
    return {
      content: DEFAULT_SITE_CONTENT,
      services: DEFAULT_SERVICES,
    };
  }
}
