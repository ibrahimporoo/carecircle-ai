import { todayISO } from "./seed-data";
import type { FamilyNote, FamilyState, Priority } from "./types";

export type Intent = "CREATE_TASK" | "QUESTION" | "WEEKLY_SUMMARY" | "ESCALATE" | "SMALLTALK";

export interface ParsedRequest {
  intent: Intent;
  title?: string;
  dueTime?: string;
  dueDate?: string;
  assigneeId?: string;
  priority: Priority;
  reason: string;
}

const URGENT_HEALTH = ["notfall", "gefallen", "sturz", "atemnot", "brustschmerz", "starke schmerzen", "blutet", "bewusstlos", "herzinfarkt", "schlaganfall", "112"];
const DIAGNOSIS = ["diagnose", "diagnostizier", "was habe ich", "bin ich krank", "welche krankheit", "ist das gefährlich", "soll ich das medikament absetzen", "dosierung ändern"];
const STOPWORDS = new Set(["der", "die", "das", "und", "oder", "ist", "sind", "was", "wann", "wer", "wie", "für", "von", "mit", "bei", "ein", "eine", "einen", "den", "dem", "des", "ich", "wir", "sie", "er", "es", "am", "im", "zu", "zum", "zur", "heute", "morgen", "bitte", "gibt", "haben", "hat", "noch", "auch", "auf", "an", "in", "um", "uhr"]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-zäöüß0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/** Lexical context ranking. In production this is replaced/augmented by
 *  pgvector cosine search over DocumentChunk.embedding (see docs). */
export function rankNotes(notes: FamilyNote[], query: string): { note: FamilyNote; score: number }[] {
  const terms = tokenize(query);
  return notes
    .map((note) => {
      const title = note.title.toLowerCase();
      const body = note.body.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (note.tags.some((t) => t.includes(term) || term.includes(t))) score += 4;
        if (title.includes(term)) score += 3;
        if (body.includes(term)) score += 1;
      }
      return { note, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function inferPriority(text: string): Priority {
  const t = text.toLowerCase();
  if (/(dringend|sofort|notfall|eilig)/.test(t)) return "URGENT";
  if (/(wichtig|medikament|tablett|rezept|arzt|blutdruck)/.test(t)) return "HIGH";
  if (/(irgendwann|wenn zeit|nicht eilig)/.test(t)) return "LOW";
  return "MEDIUM";
}

function parseTime(text: string): string | undefined {
  const colon = text.match(/(\d{1,2}):(\d{2})/);
  if (colon) return `${colon[1].padStart(2, "0")}:${colon[2]}`;
  const uhr = text.match(/(?:um\s*)?(\d{1,2})(?:\s*uhr|\s*h\b)/i);
  if (uhr) {
    const h = Number(uhr[1]);
    if (h >= 0 && h <= 23) return `${String(h).padStart(2, "0")}:00`;
  }
  if (/morgens|früh/.test(text)) return "08:00";
  if (/mittags/.test(text)) return "12:00";
  if (/nachmittags/.test(text)) return "15:00";
  if (/abends/.test(text)) return "18:00";
  return undefined;
}

function parseAssignee(text: string, state: FamilyState): string | undefined {
  const t = text.toLowerCase();
  // Named people win over generic places ("Erinnere Anna ... Apotheke").
  for (const m of state.members) {
    const first = m.name.split(" ")[0].toLowerCase();
    if (m.role !== "PARTNER" && t.includes(first)) return m.id;
  }
  if (/(apotheke)/.test(t)) return "apotheke";
  if (/(pflegedienst|pflege)/.test(t)) return "pflege";
  if (/(oma|margarete|mutter)/.test(t)) return "margarete";
  return undefined;
}

function cleanTitle(text: string): string {
  let title = text
    .replace(/^(bitte\s+)?(erinnere|erinnern|erstelle|erstell|lege|leg|trage|trag|füge|fuege|plane|plan)\b[^,.:;]*/i, "")
    .replace(/\b(aufgabe|erinnerung|termin)\b/gi, "")
    .replace(/\b(heute|morgen|dringend|sofort|bitte)\b/gi, "")
    .replace(/(?:um\s*)?\d{1,2}(:\d{2})?\s*(uhr|h)?\b/gi, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, "")
    .trim();
  if (title.length < 3) title = text.trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
}

export function parseRequest(message: string, state: FamilyState): ParsedRequest {
  const t = message.toLowerCase();
  const priority = inferPriority(message);

  if (URGENT_HEALTH.some((k) => t.includes(k))) {
    return { intent: "ESCALATE", priority: "URGENT", reason: "Möglicher Notfall erkannt – an Menschen eskalieren, keine KI-Einschätzung." };
  }
  if (DIAGNOSIS.some((k) => t.includes(k))) {
    return { intent: "ESCALATE", priority: "HIGH", reason: "Medizinische Diagnose ist nicht erlaubt – an Arzt/Familie verweisen." };
  }
  if (/(zusammenfassung|wochenüberblick|wochenbericht|wie war die woche|überblick)/.test(t)) {
    return { intent: "WEEKLY_SUMMARY", priority, reason: "Wochenzusammenfassung angefragt." };
  }
  const wantsTask =
    /(erinnere|erinnerung|aufgabe|erstelle|lege an|trage ein|plane|kaufen|abholen|anrufen|besorgen|mitbringen)/.test(t) ||
    (/\bum\s*\d{1,2}/.test(t) && /(soll|muss|bitte)/.test(t));
  if (wantsTask) {
    return {
      intent: "CREATE_TASK",
      title: cleanTitle(message),
      dueTime: parseTime(t) ?? "10:00",
      dueDate: t.includes("morgen") ? todayISO(1) : todayISO(),
      assigneeId: parseAssignee(t, state) ?? "anna",
      priority,
      reason: "Aufgaben-Erstellung aus natürlicher Sprache erkannt.",
    };
  }
  if (/(was|wann|wer|wie|welche|wo|gibt es|\?)/.test(t)) {
    return { intent: "QUESTION", priority, reason: "Frage an den Familienkontext erkannt." };
  }
  return { intent: "SMALLTALK", priority, reason: "Kein klarer Auftrag erkannt." };
}

export function weeklySummary(state: FamilyState): string {
  const done = state.tasks.filter((x) => x.status === "DONE");
  const open = state.tasks.filter((x) => x.status === "OPEN");
  const important = open.filter((x) => x.priority === "HIGH" || x.priority === "URGENT");
  const next = [...state.appointments].sort((a, b) => a.date.localeCompare(b.date))[0];
  const lines = [
    `Wochenüberblick für ${state.seniorName}: ${done.length} Aufgabe(n) erledigt, ${open.length} noch offen.`,
  ];
  if (important.length) lines.push(`Wichtig offen: ${important.map((x) => `${x.title} (${x.dueTime} Uhr)`).join(", ")}.`);
  if (next) lines.push(`Nächster Termin: ${next.title} mit ${next.withWhom} am ${next.date} um ${next.time} Uhr (${next.location}).`);
  lines.push("Stimmung: Der Tagesrhythmus mit Spaziergang und Familienanrufen bleibt stabil eingeplant.");
  return lines.join(" ");
}

export interface AgentAnswer {
  intent: Intent;
  reply: string;
  confidence: number;
  sources: { title: string; source: string }[];
  escalated: boolean;
}

/** Deterministic, grounded answer used when no LLM key is configured,
 *  and as the safety layer in front of any LLM provider. */
export function answerQuestion(message: string, state: FamilyState): AgentAnswer {
  const parsed = parseRequest(message, state);
  if (parsed.intent === "ESCALATE") {
    return {
      intent: "ESCALATE",
      reply:
        "Das klingt wichtig und gehört in menschliche Hände. Ich stelle keine medizinische Diagnose. Bitte rufe jetzt Anna oder den Pflegedienst Sonnenschein an – im akuten Notfall die 112. Ich habe den Vorgang im Protokoll vermerkt.",
      confidence: 1,
      sources: [{ title: "Notfallkontakte", source: "Familiennotiz von Anna" }],
      escalated: true,
    };
  }
  if (parsed.intent === "WEEKLY_SUMMARY") {
    return { intent: parsed.intent, reply: weeklySummary(state), confidence: 0.95, sources: [{ title: "Aufgaben & Termine", source: "CareCircle Tagesplan" }], escalated: false };
  }
  const ranked = rankNotes(state.notes, message).slice(0, 3);
  const t = message.toLowerCase();
  const relevantTasks = state.tasks.filter((task) => tokenize(message).some((term) => task.title.toLowerCase().includes(term)));
  const relevantAppointments = state.appointments.filter((a) => tokenize(message).some((term) => `${a.title} ${a.withWhom}`.toLowerCase().includes(term)) || /termin|arzt/.test(t));

  const parts: string[] = [];
  if (ranked.length) parts.push(ranked[0].note.body);
  if (relevantAppointments.length) {
    const a = relevantAppointments[0];
    parts.push(`Passender Termin: ${a.title} mit ${a.withWhom} am ${a.date} um ${a.time} Uhr, ${a.location}.${a.note ? ` Hinweis: ${a.note}` : ""}`);
  }
  if (relevantTasks.length) {
    parts.push(`Offene Aufgabe dazu: ${relevantTasks.map((x) => `${x.title} (${x.dueTime} Uhr, ${x.status === "DONE" ? "erledigt" : "offen"})`).join(", ")}.`);
  }
  if (!parts.length) {
    return {
      intent: "QUESTION",
      reply: "Dazu habe ich in den Familiennotizen nichts Verlässliches gefunden. Ich erfinde nichts dazu – bitte ergänzt die Information als Notiz oder fragt Anna direkt.",
      confidence: 0.25,
      sources: [],
      escalated: false,
    };
  }
  const topScore = ranked[0]?.score ?? 0;
  return {
    intent: "QUESTION",
    reply: parts.join(" "),
    confidence: Math.min(0.95, 0.45 + topScore * 0.08),
    sources: ranked.map((r) => ({ title: r.note.title, source: r.note.source })),
    escalated: false,
  };
}
