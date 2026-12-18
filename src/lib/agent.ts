import { localizeAppointment, localizeNote, localizeTask, todayISO } from "./seed-data";
import type { FamilyNote, FamilyState, Lang, Priority } from "./types";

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
    .replace(/[^a-zäöüß0-9\u0600-\u06FF\s-]/g, " ")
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

const SUMMARY_TEXT: Record<
  Lang,
  {
    overview: (name: string, done: number, open: number) => string;
    important: (items: string) => string;
    next: (title: string, withWhom: string, date: string, time: string, location: string) => string;
    mood: string;
  }
> = {
  de: {
    overview: (name, done, open) => `Wochenüberblick für ${name}: ${done} Aufgabe(n) erledigt, ${open} noch offen.`,
    important: (items) => `Wichtig offen: ${items}.`,
    next: (title, withWhom, date, time, location) => `Nächster Termin: ${title} mit ${withWhom} am ${date} um ${time} Uhr (${location}).`,
    mood: "Stimmung: Der Tagesrhythmus mit Spaziergang und Familienanrufen bleibt stabil eingeplant.",
  },
  en: {
    overview: (name, done, open) => `Weekly overview for ${name}: ${done} task(s) done, ${open} still open.`,
    important: (items) => `Important and still open: ${items}.`,
    next: (title, withWhom, date, time, location) => `Next appointment: ${title} with ${withWhom} on ${date} at ${time} (${location}).`,
    mood: "Mood: the daily rhythm with a walk and family calls stays steadily planned.",
  },
  ar: {
    overview: (name, done, open) => `نظرة على أسبوع ${name}: أُنجزت ${done} مهمة، وما زالت ${open} مفتوحة.`,
    important: (items) => `مهام مهمة ما زالت مفتوحة: ${items}.`,
    next: (title, withWhom, date, time, location) => `الموعد التالي: ${title} مع ${withWhom} في ${date} في الساعة ${time} (${location}).`,
    mood: "الأجواء: إيقاع اليوم مع النزهة ومكالمات العائلة ما زال مخططًا بثبات.",
  },
};

const LOCALES: Record<Lang, string> = { de: "de-DE", en: "en-GB", ar: "ar-EG" };

export function formatDate(isoDate: string, lang: Lang): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(LOCALES[lang], { weekday: "long", day: "numeric", month: "long" }).format(date);
}

export function weeklySummary(state: FamilyState, lang: Lang = "de"): string {
  const text = SUMMARY_TEXT[lang];
  const done = state.tasks.filter((x) => x.status === "DONE");
  const open = state.tasks.filter((x) => x.status === "OPEN");
  const important = open.filter((x) => x.priority === "HIGH" || x.priority === "URGENT");
  const next = [...state.appointments].sort((a, b) => a.date.localeCompare(b.date))[0];
  const lines = [text.overview(state.seniorName, done.length, open.length)];
  if (important.length) {
    lines.push(text.important(important.map((x) => `${localizeTask(x, lang).title} (${x.dueTime})`).join(", ")));
  }
  if (next) {
    const a = localizeAppointment(next, lang);
    lines.push(text.next(a.title, a.withWhom, formatDate(a.date, lang), a.time, a.location));
  }
  lines.push(text.mood);
  return lines.join(" ");
}

export interface AgentAnswer {
  intent: Intent;
  reply: string;
  confidence: number;
  sources: { title: string; source: string }[];
  escalated: boolean;
}

const ANSWER_TEXT: Record<
  Lang,
  {
    escalation: string;
    summarySource: { title: string; source: string };
    appointment: (title: string, withWhom: string, date: string, time: string, location: string, note?: string) => string;
    openTask: (items: string) => string;
    done: string;
    open: string;
    unknown: string;
  }
> = {
  de: {
    escalation:
      "Das klingt wichtig und gehört in menschliche Hände. Ich stelle keine medizinische Diagnose. Bitte rufe jetzt Anna oder den Pflegedienst Sonnenschein an – im akuten Notfall die 112. Ich habe den Vorgang im Protokoll vermerkt.",
    summarySource: { title: "Aufgaben & Termine", source: "CareCircle Tagesplan" },
    appointment: (title, withWhom, date, time, location, note) =>
      `Passender Termin: ${title} mit ${withWhom} am ${date} um ${time} Uhr, ${location}.${note ? ` Hinweis: ${note}` : ""}`,
    openTask: (items) => `Offene Aufgabe dazu: ${items}.`,
    done: "erledigt",
    open: "offen",
    unknown:
      "Dazu habe ich in den Familiennotizen nichts Verlässliches gefunden. Ich erfinde nichts dazu – bitte ergänzt die Information als Notiz oder fragt Anna direkt.",
  },
  en: {
    escalation:
      "That sounds important and belongs in human hands. I do not make medical diagnoses. Please call Anna or the Sonnenschein care service now – in an acute emergency, call 112. I have noted this in the log.",
    summarySource: { title: "Tasks & appointments", source: "CareCircle daily plan" },
    appointment: (title, withWhom, date, time, location, note) =>
      `Matching appointment: ${title} with ${withWhom} on ${date} at ${time}, ${location}.${note ? ` Note: ${note}` : ""}`,
    openTask: (items) => `Related open task: ${items}.`,
    done: "done",
    open: "open",
    unknown:
      "I found nothing reliable about that in the family notes. I will not invent anything – please add the information as a note or ask Anna directly.",
  },
  ar: {
    escalation:
      "يبدو هذا مهمًا ويحتاج إلى تدخل بشري. أنا لا أقدّم أي تشخيص طبي. اتصلوا الآن بآنا أو بخدمة الرعاية «زوننشاين» – وفي الطوارئ الحادة اتصلوا بـ112. لقد سجّلت الأمر في السجل.",
    summarySource: { title: "المهام والمواعيد", source: "خطة CareCircle اليومية" },
    appointment: (title, withWhom, date, time, location, note) =>
      `الموعد المناسب: ${title} مع ${withWhom} في ${date} في الساعة ${time}، ${location}.${note ? ` ملاحظة: ${note}` : ""}`,
    openTask: (items) => `المهمة المفتوحة المرتبطة: ${items}.`,
    done: "منجزة",
    open: "مفتوحة",
    unknown:
      "لم أجد شيئًا موثوقًا عن ذلك في ملاحظات العائلة. لن أخترع شيئًا – أضيفوا المعلومة كملاحظة أو اسألوا آنا مباشرة.",
  },
};

/** Deterministic, grounded answer used when no LLM key is configured,
 *  and as the safety layer in front of any LLM provider.
 *  Intent parsing is German; reply templates and quoted seed content are
 *  rendered in `lang`. Ranking matches against German + localized text,
 *  so German suggestion chips keep working in every UI language. */
export function answerQuestion(message: string, state: FamilyState, lang: Lang = "de"): AgentAnswer {
  const text = ANSWER_TEXT[lang];
  const parsed = parseRequest(message, state);
  if (parsed.intent === "ESCALATE") {
    const emergency = state.notes.find((n) => n.id === "n4");
    const localized = emergency ? localizeNote(emergency, lang) : undefined;
    return {
      intent: "ESCALATE",
      reply: text.escalation,
      confidence: 1,
      sources: localized ? [{ title: localized.title, source: localized.source }] : [],
      escalated: true,
    };
  }
  if (parsed.intent === "WEEKLY_SUMMARY") {
    return { intent: parsed.intent, reply: weeklySummary(state, lang), confidence: 0.95, sources: [text.summarySource], escalated: false };
  }
  // Rank against merged German + localized note text; render localized copies.
  const mergedNotes = state.notes.map((note) => {
    const localized = localizeNote(note, lang);
    return {
      ...note,
      title: `${note.title} ${localized.title}`,
      body: `${note.body} ${localized.body}`,
      tags: [...note.tags, ...localized.tags],
    };
  });
  const ranked = rankNotes(mergedNotes, message)
    .slice(0, 3)
    .map(({ note, score }) => ({ note: localizeNote(state.notes.find((n) => n.id === note.id) ?? note, lang), score }));
  const t = message.toLowerCase();
  const relevantTasks = state.tasks.filter((task) => tokenize(message).some((term) => task.title.toLowerCase().includes(term)));
  const relevantAppointments = state.appointments.filter((a) => tokenize(message).some((term) => `${a.title} ${a.withWhom}`.toLowerCase().includes(term)) || /termin|arzt/.test(t));

  const parts: string[] = [];
  if (ranked.length) parts.push(ranked[0].note.body);
  if (relevantAppointments.length) {
    const a = localizeAppointment(relevantAppointments[0], lang);
    parts.push(text.appointment(a.title, a.withWhom, formatDate(a.date, lang), a.time, a.location, a.note));
  }
  if (relevantTasks.length) {
    parts.push(
      text.openTask(
        relevantTasks
          .map((x) => `${localizeTask(x, lang).title} (${x.dueTime}, ${x.status === "DONE" ? text.done : text.open})`)
          .join(", "),
      ),
    );
  }
  if (!parts.length) {
    return { intent: "QUESTION", reply: text.unknown, confidence: 0.25, sources: [], escalated: false };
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
