import { NextResponse } from "next/server";
import { answerQuestion, parseRequest } from "@/lib/agent";
import { maybeRephrase } from "@/lib/ai-provider";
import { createTask, getState, pushActivity, pushAudit } from "@/lib/repository";
import { assistantRequestSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = assistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Bitte eine Nachricht eingeben." }, { status: 400 });
  }
  const { message, actorName } = parsed.data;
  const state = getState();
  const intent = parseRequest(message, state);

  if (intent.intent === "CREATE_TASK" && intent.title) {
    const assignee = state.members.find((m) => m.id === intent.assigneeId);
    const task = createTask({
      title: intent.title,
      priority: intent.priority,
      assigneeId: intent.assigneeId ?? "anna",
      dueTime: intent.dueTime ?? "10:00",
      dueDate: intent.dueDate,
      category: /medikament|tablett|rezept|arzt/.test(message.toLowerCase()) ? "Gesundheit" : "Alltag",
      createdBy: "CareCircle Assistent",
      shared: true,
    });
    const reply = `Erledigt. Ich habe die Aufgabe „${task.title}“ für ${assignee?.name ?? "Anna Weber"} angelegt – ${task.dueDate === new Date().toISOString().slice(0, 10) ? "heute" : `am ${task.dueDate}`} um ${task.dueTime} Uhr, Priorität ${task.priority}.`;
    pushAudit("agent.create_task", actorName, reply, ["Tagesplan"]);
    pushActivity("CareCircle Assistent", `hat per Sprachnachricht die Aufgabe „${task.title}“ angelegt.`, "agent");
    return NextResponse.json({
      intent: intent.intent,
      reply,
      confidence: 0.9,
      sources: [{ title: "Tagesplan", source: "CareCircle Aufgaben" }],
      escalated: false,
      provider: "Lokaler Agent (deterministisch)",
      task,
    });
  }

  const answer = answerQuestion(message, state);
  const { text, provider } = answer.escalated
    ? { text: answer.reply, provider: "Lokaler Agent (Sicherheitsregel)" }
    : await maybeRephrase(answer.reply);
  pushAudit(
    answer.escalated ? "agent.escalate" : `agent.${answer.intent.toLowerCase()}`,
    actorName,
    `Frage: „${message}“ → ${text.slice(0, 160)}`,
    answer.sources.map((s) => s.title),
  );
  if (answer.escalated) pushActivity("CareCircle Assistent", "hat eine wichtige Gesundheitsnachricht an Anna und den Pflegedienst eskaliert.", "agent");
  return NextResponse.json({ ...answer, reply: text, provider });
}
