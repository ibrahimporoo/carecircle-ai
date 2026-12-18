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

const URGENT_HEALTH = [
  "notfall", "gefallen", "sturz", "atemnot", "brustschmerz", "starke schmerzen", "blutet", "bewusstlos", "herzinfarkt", "schlaganfall", "112",
  "emergency", "has fallen", "fell down", "can't breathe", "cannot breathe", "chest pain", "severe pain", "bleeding", "unconscious", "heart attack", "stroke",
  "طوارئ", "سقطت", "وقعت", "ضيق تنفس", "ألم في الصدر", "ألم شديد", "آلام شديدة", "تنزف", "نزيف", "فاقدة الوعي", "أزمة قلبية", "جلطة",
];
const DIAGNOSIS = [
  "diagnose", "diagnostizier", "was habe ich", "bin ich krank", "welche krankheit", "ist das gefährlich", "soll ich das medikament absetzen", "dosierung ändern",
  "diagnos", "what do i have", "am i sick", "am i ill", "which disease", "is it dangerous", "should i stop taking", "change the dosage", "change my dosage",
  "تشخيص", "شخّص", "شخص حالتي", "ما مرضي", "هل أنا مريضة", "هل هذا خطير", "أوقف الدواء", "أغير الجرعة", "تغيير الجرعة",
];

/** Normalise Arabic-Indic digits (٩) to ASCII so time parsing works in Arabic input. */
function normalizeDigits(text: string): string {
  return text.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}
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
  if (/(dringend|sofort|notfall|eilig|urgent|immediately|as soon as possible|عاجل|فورًا|فورا|حالًا|حالا)/.test(t)) return "URGENT";
  if (/(wichtig|medikament|tablett|rezept|arzt|blutdruck|important|medication|medicine|tablet|prescription|doctor|blood pressure|مهم|دواء|أدوية|حبوب|وصفة|طبيب|ضغط الدم)/.test(t)) return "HIGH";
  if (/(irgendwann|wenn zeit|nicht eilig|sometime|when you have time|not urgent|في أي وقت|عندما يتسع الوقت|غير عاجل)/.test(t)) return "LOW";
  return "MEDIUM";
}

function parseTime(rawText: string): string | undefined {
  const text = normalizeDigits(rawText);
  const colon = text.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i);
  if (colon) {
    let h = Number(colon[1]);
    if (colon[3]?.toLowerCase() === "pm" && h < 12) h += 12;
    if (colon[3]?.toLowerCase() === "am" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${colon[2]}`;
  }
  const hour =
    text.match(/(?:um\s*|at\s*|الساعة\s*)?(\d{1,2})(?:\s*uhr|\s*h\b|\s*o'clock|\s*(am|pm)\b)/i) ??
    text.match(/(?:um|at|الساعة)\s*(\d{1,2})\b/i);
  if (hour) {
    let h = Number(hour[1]);
    const meridiem = hour[2]?.toLowerCase();
    if (meridiem === "pm" && h < 12) h += 12;
    if (meridiem === "am" && h === 12) h = 0;
    if (!meridiem && /(مساءً|مساء|بعد الظهر)/.test(text) && h < 12) h += 12;
    if (h >= 0 && h <= 23) return `${String(h).padStart(2, "0")}:00`;
  }
  const arabicHour = text.match(/الساعة\s*(\d{1,2})/);
  if (arabicHour) {
    let h = Number(arabicHour[1]);
    if (/(مساءً|مساء|بعد الظهر)/.test(text) && h < 12) h += 12;
    if (h >= 0 && h <= 23) return `${String(h).padStart(2, "0")}:00`;
  }
  if (/morgens|früh|in the morning|morning|صباحًا|صباحا|في الصباح/.test(text)) return "08:00";
  if (/mittags|at noon|midday|ظهرًا|ظهرا|في الظهر/.test(text)) return "12:00";
  if (/nachmittags|in the afternoon|afternoon|بعد الظهر|عصرًا|عصرا/.test(text)) return "15:00";
  if (/abends|in the evening|evening|مساءً|مساء|في المساء/.test(text)) return "18:00";
  return undefined;
}

function parseAssignee(text: string, state: FamilyState): string | undefined {
  const t = text.toLowerCase();
  // Named people win over generic places ("Erinnere Anna ... Apotheke").
  for (const m of state.members) {
    const first = m.name.split(" ")[0].toLowerCase();
    if (m.role !== "PARTNER" && t.includes(first)) return m.id;
  }
  if (/(apotheke|pharmacy|صيدلية)/.test(t)) return "apotheke";
  if (/(pflegedienst|pflege|care service|home care|خدمة الرعاية|الرعاية المنزلية)/.test(t)) return "pflege";
  if (/(oma|margarete|mutter|grandma|grandmother|mother|الجدة|جدتي|الأم|أمي)/.test(t)) return "margarete";
  return undefined;
}

function cleanTitle(rawText: string): string {
  let title = normalizeDigits(rawText)
    .replace(/^(bitte\s+)?(erinnere|erinnern|erstelle|erstell|lege|leg|trage|trag|füge|fuege|plane|plan)\b[^,.:;]*/i, "")
    .replace(/^(please\s+)?(remind|create|add|schedule|plan)\b[^,.:;]*/i, "")
    .replace(/^(من فضلك\s+)?(ذكّرني|ذكرني|ذكّري|ذكري|أنشئ|انشئ|أضف|اضف|خطط)\s*/i, "")
    .replace(/\b(aufgabe|erinnerung|termin|task|reminder|appointment)\b/gi, "")
    .replace(/(مهمة|تذكير|موعد)/g, "")
    .replace(/\b(heute|morgen|dringend|sofort|bitte|today|tomorrow|urgent|immediately|please)\b/gi, "")
    .replace(/(اليوم|غدًا|غدا|بكرة|عاجل|فورًا|فورا|من فضلك)/g, "")
    .replace(/(?:um\s*|at\s*|الساعة\s*)?\d{1,2}(:\d{2})?\s*(uhr|h|am|pm)?\b/gi, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, "")
    .trim();
  if (title.length < 3) title = rawText.trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
}

export function parseRequest(message: string, state: FamilyState): ParsedRequest {
  const t = normalizeDigits(message.toLowerCase());
  const priority = inferPriority(message);

  if (URGENT_HEALTH.some((k) => t.includes(k))) {
    return { intent: "ESCALATE", priority: "URGENT", reason: "Möglicher Notfall erkannt – an Menschen eskalieren, keine KI-Einschätzung." };
  }
  if (DIAGNOSIS.some((k) => t.includes(k))) {
    return { intent: "ESCALATE", priority: "HIGH", reason: "Medizinische Diagnose ist nicht erlaubt – an Arzt/Familie verweisen." };
  }
  if (/(zusammenfassung|wochenüberblick|wochenbericht|wie war die woche|überblick|weekly summary|week summary|summary of the week|how was the week|ملخص الأسبوع|ملخص الاسبوع|كيف كان الأسبوع|كيف كان الاسبوع|نظرة على الأسبوع)/.test(t)) {
    return { intent: "WEEKLY_SUMMARY", priority, reason: "Wochenzusammenfassung angefragt." };
  }
  const wantsTask =
    /(erinnere|erinnerung|aufgabe|erstelle|lege an|trage ein|plane|kaufen|abholen|anrufen|besorgen|mitbringen)/.test(t) ||
    /(remind|reminder|create a task|add a task|schedule|buy|pick up|call|bring)/.test(t) ||
    /(ذكّرني|ذكرني|ذكّري|ذكري|تذكير|مهمة|أنشئ|انشئ|أضف|اضف|اشتري|اشترِ|أحضر|احضر|اتصل|اجلب)/.test(t) ||
    (/\b(um|at)\s*\d{1,2}/.test(t) && /(soll|muss|bitte|please|should)/.test(t)) ||
    (/الساعة\s*\d{1,2}/.test(t) && /(من فضلك|لازم|يجب)/.test(t));
  if (wantsTask) {
    return {
      intent: "CREATE_TASK",
      title: cleanTitle(message),
      dueTime: parseTime(t) ?? "10:00",
      dueDate: /(morgen|tomorrow|غدًا|غدا|بكرة)/.test(t) ? todayISO(1) : todayISO(),
      assigneeId: parseAssignee(t, state) ?? "anna",
      priority,
      reason: "Aufgaben-Erstellung aus natürlicher Sprache erkannt.",
    };
  }
  if (/(was|wann|wer|wie|welche|wo|gibt es|what|when|who|how|which|where|is there|are there|ماذا|متى|من|كيف|أي|أين|هل|\?|؟)/.test(t)) {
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
 *  Intent parsing covers German, English and Arabic phrasings; reply
 *  templates and quoted seed content are rendered in `lang`. Ranking
 *  matches against German + localized text, so suggestion chips keep
 *  working in every UI language. */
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
  const relevantAppointments = state.appointments.filter((a) => tokenize(message).some((term) => `${a.title} ${a.withWhom}`.toLowerCase().includes(term)) || /termin|arzt|appointment|doctor|موعد|طبيب/.test(t));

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
