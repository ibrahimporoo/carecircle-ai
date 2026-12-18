import { NextResponse } from "next/server";
import { createTask, getDashboard } from "@/lib/repository";
import { parseLang } from "@/lib/i18n";
import { createTaskSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const lang = parseLang(new URL(request.url).searchParams.get("lang"));
  return NextResponse.json(getDashboard(lang));
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues.map((i) => i.message).join(" ") }, { status: 400 });
  }
  try {
    const task = createTask(parsed.data);
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unbekannter Fehler" }, { status: 400 });
  }
}
