import { NextResponse } from "next/server";
import { deleteTask, updateTask } from "@/lib/repository";
import { updateTaskSchema } from "@/lib/validation";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues.map((i) => i.message).join(" ") }, { status: 400 });
  }
  const task = updateTask(id, parsed.data);
  if (!task) return NextResponse.json({ error: "Aufgabe nicht gefunden." }, { status: 404 });
  return NextResponse.json({ task });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!deleteTask(id)) return NextResponse.json({ error: "Aufgabe nicht gefunden." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
