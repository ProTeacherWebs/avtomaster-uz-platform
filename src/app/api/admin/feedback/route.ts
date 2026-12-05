import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { feedbackRequests } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(feedbackRequests)
    .orderBy(desc(feedbackRequests.createdAt), desc(feedbackRequests.id))
    .limit(100);

  return NextResponse.json({
    requests: rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}
