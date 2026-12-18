import { NextResponse } from "next/server";
import { createTask, getState, listTasks } from "@/lib/repository";
import { createTaskSchema } from "@/lib/validation";

export async function GET() {
  const state = getState();
  return NextResponse.json({
    seniorName: state.seniorName,
    members: state.members,
    tasks: listTasks(),
    appointments: state.appointments,
    activity: state.activity.slice(0, 12),
  });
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
