import { NextResponse } from "next/server";
import { answerQuestion, parseRequest } from "@/lib/agent";
import { maybeRephrase } from "@/lib/ai-provider";
import { createTask, getState, pushActivity, pushAudit } from "@/lib/repository";
import { assistantRequestSchema } from "@/lib/validation";
import { DICT, parseLang } from "@/lib/i18n";
import { localizeActor } from "@/lib/seed-data";
import type { Lang } from "@/lib/types";

const REPLY_TEXT: Record<
  Lang,
  {
    created: (title: string, assignee: string, when: string, time: string, priority: string) => string;
    today: string;
    on: (date: string) => string;
    source: { title: string; source: string };
    safetyProvider: string;
    askMessage: string;
  }
> = {
  de: {
    created: (title, assignee, when, time, priority) =>
      `Erledigt. Ich habe die Aufgabe „${title}“ für ${assignee} angelegt – ${when} um ${time} Uhr, Priorität ${priority}.`,
    today: "heute",
    on: (date) => `am ${date}`,
    source: { title: "Tagesplan", source: "CareCircle Aufgaben" },
    safetyProvider: "Lokaler Agent (Sicherheitsregel)",
    askMessage: "Bitte eine Nachricht eingeben.",
  },
  en: {
    created: (title, assignee, when, time, priority) =>
      `Done. I created the task “${title}” for ${assignee} – ${when} at ${time}, priority ${priority}.`,
    today: "today",
    on: (date) => `on ${date}`,
    source: { title: "Daily plan", source: "CareCircle tasks" },
    safetyProvider: "Local agent (safety rule)",
    askMessage: "Please enter a message.",
  },
  ar: {
    created: (title, assignee, when, time, priority) =>
      `تم. أنشأت المهمة «${title}» لـ${assignee} – ${when} في الساعة ${time}، الأولوية ${priority}.`,
    today: "اليوم",
    on: (date) => `في ${date}`,
    source: { title: "خطة اليوم", source: "مهام CareCircle" },
    safetyProvider: "الوكيل المحلي (قاعدة السلامة)",
    askMessage: "أدخل رسالة من فضلك.",
  },
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = assistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    const lang = parseLang((body as { lang?: string } | null)?.lang);
    return NextResponse.json({ error: REPLY_TEXT[lang].askMessage }, { status: 400 });
  }
  const { message, actorName, lang } = parsed.data;
  const replyText = REPLY_TEXT[lang];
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
    const reply = replyText.created(
      task.title,
      localizeActor(assignee?.name ?? "Anna Weber", lang),
      task.dueDate === new Date().toISOString().slice(0, 10) ? replyText.today : replyText.on(task.dueDate),
      task.dueTime,
      DICT[lang].priorities[task.priority],
    );
    pushAudit("agent.create_task", actorName, reply, ["Tagesplan"]);
    pushActivity("CareCircle Assistent", `hat per Sprachnachricht die Aufgabe „${task.title}“ angelegt.`, "agent", { key: "agentTaskCreated", title: task.title });
    return NextResponse.json({
      intent: intent.intent,
      reply,
      confidence: 0.9,
      sources: [replyText.source],
      escalated: false,
      provider: lang === "de" ? "Lokaler Agent (deterministisch)" : lang === "en" ? "Local agent (deterministic)" : "الوكيل المحلي (حتمي)",
      task,
    });
  }

  const answer = answerQuestion(message, state, lang);
  const { text, provider } = answer.escalated
    ? { text: answer.reply, provider: replyText.safetyProvider }
    : await maybeRephrase(answer.reply, lang);
  pushAudit(
    answer.escalated ? "agent.escalate" : `agent.${answer.intent.toLowerCase()}`,
    actorName,
    `Frage: „${message}“ → ${text.slice(0, 160)}`,
    answer.sources.map((s) => s.title),
  );
  if (answer.escalated) pushActivity("CareCircle Assistent", "hat eine wichtige Gesundheitsnachricht an Anna und den Pflegedienst eskaliert.", "agent", { key: "escalated" });
  return NextResponse.json({ ...answer, reply: text, provider });
}
