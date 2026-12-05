import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminPassword, setAdminSessionCookie } from "@/lib/auth";

const loginSchema = z.object({
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Введите пароль." }, { status: 400 });
    }

    if (parsed.data.password !== getAdminPassword()) {
      return NextResponse.json(
        { error: "Неверный пароль администратора." },
        { status: 401 }
      );
    }

    await setAdminSessionCookie();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ошибка авторизации." }, { status: 500 });
  }
}
