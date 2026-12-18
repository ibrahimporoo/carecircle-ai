import type { ActivityEntry, Appointment, FamilyNote, FamilyState, Lang, Member, Task } from "./types";

export function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function seedState(): FamilyState {
  const today = todayISO();
  const now = new Date().toISOString();
  return {
    seniorName: "Margarete",
    members: [
      { id: "margarete", name: "Margarete Weber", role: "SENIOR", relation: "Mutter / Oma", initials: "MW" },
      { id: "anna", name: "Anna Weber", role: "RELATIVE", relation: "Tochter", initials: "AW" },
      { id: "jonas", name: "Jonas Weber", role: "RELATIVE", relation: "Enkel", initials: "JW" },
      { id: "pflege", name: "Pflegedienst Sonnenschein", role: "PARTNER", relation: "Pflegepartner", initials: "PS" },
      { id: "apotheke", name: "Stadt-Apotheke", role: "PARTNER", relation: "Apotheke", initials: "SA" },
    ],
    tasks: [
      { id: "t1", title: "Morgens Tabletten einnehmen", description: "Blutdrucktablette mit einem Glas Wasser.", status: "DONE", priority: "HIGH", assigneeId: "margarete", dueTime: "08:00", dueDate: today, category: "Gesundheit", createdBy: "Anna Weber", createdAt: now, completedAt: now, shared: true },
      { id: "t2", title: "Spaziergang im Park", description: "30 Minuten, Rollator mitnehmen, danach Tee.", status: "OPEN", priority: "MEDIUM", assigneeId: "jonas", dueTime: "10:30", dueDate: today, category: "Alltag", createdBy: "Anna Weber", createdAt: now, shared: true },
      { id: "t3", title: "Rezept bei der Apotheke abholen", status: "OPEN", priority: "HIGH", assigneeId: "apotheke", dueTime: "12:00", dueDate: today, category: "Gesundheit", createdBy: "CareCircle Assistent", createdAt: now, shared: true },
      { id: "t4", title: "Einkauf: Milch, Brot, Äpfel", status: "OPEN", priority: "LOW", assigneeId: "anna", dueTime: "16:00", dueDate: today, category: "Einkauf", createdBy: "Margarete Weber", createdAt: now, shared: false },
      { id: "t5", title: "Videoanruf mit den Enkeln", status: "OPEN", priority: "MEDIUM", assigneeId: "jonas", dueTime: "18:30", dueDate: today, category: "Familie", createdBy: "Jonas Weber", createdAt: now, shared: true },
      { id: "t6", title: "Blutdruck messen und eintragen", status: "OPEN", priority: "HIGH", assigneeId: "pflege", dueTime: "19:00", dueDate: today, category: "Gesundheit", createdBy: "Pflegedienst Sonnenschein", createdAt: now, shared: true },
      { id: "t7", title: "Kleine Bewegung: 5 Minuten Schulterkreisen", description: "Sanft, im Sitzen. Nur so viel, wie gut tut.", status: "OPEN", priority: "LOW", assigneeId: "margarete", dueTime: "11:15", dueDate: today, category: "Bewegung", createdBy: "CareCircle Assistent", createdAt: now, shared: true },
      { id: "t8", title: "Technik-Hilfe: Fotos auf dem Handy ansehen", description: "Jonas zeigt Schritt für Schritt, wie die Familienfotos geöffnet werden.", status: "OPEN", priority: "LOW", assigneeId: "jonas", dueTime: "17:00", dueDate: today, category: "Technik", createdBy: "Jonas Weber", createdAt: now, shared: true },
    ],
    appointments: [
      { id: "a1", title: "Hausarzt-Kontrolle", withWhom: "Dr. Lehmann", date: todayISO(1), time: "09:15", location: "Praxis Dr. Lehmann, Lindenstraße 12", note: "Medikamentenplan mitnehmen." },
      { id: "a2", title: "Physiotherapie", withWhom: "Praxis Bewegung", date: todayISO(3), time: "11:00", location: "Praxis Bewegung, Markt 4" },
      { id: "a3", title: "Geburtstag von Jonas", withWhom: "Familie Weber", date: todayISO(5), time: "15:00", location: "Bei Anna zu Hause", note: "Kuchen ist bestellt." },
    ],
    notes: [
      { id: "n1", title: "Medikamentenplan", body: "Margarete nimmt morgens eine Blutdrucktablette und abends eine Magentablette. Neue Rezepte holt die Stadt-Apotheke ab und liefert sie nach Hause.", tags: ["medikamente", "tabletten", "rezept", "apotheke", "blutdruck"], source: "Familiennotiz von Anna", updatedAt: now, context: { type: "medication", morning: "Blutdrucktablette", evening: "Magentablette" } },
      { id: "n2", title: "Allergien und Hinweise", body: "Allergie gegen Penicillin. Bei Arztbesuchen immer den Allergiepass und den Medikamentenplan mitnehmen.", tags: ["allergie", "penicillin", "arzt", "allergiepass"], source: "Arztbrief (Familienarchiv)", updatedAt: now, context: { type: "health-note", allergy: "Penicillin" } },
      { id: "n3", title: "Tagesrhythmus", body: "Margarete steht um 7:30 Uhr auf, frühstückt in Ruhe und macht gern einen Spaziergang vor dem Mittagessen. Nach 20 Uhr keine Termine mehr, sie geht früh schlafen.", tags: ["alltag", "spaziergang", "frühstück", "schlafen", "rhythmus"], source: "Familiennotiz von Jonas", updatedAt: now, context: { type: "routine", wakeUp: "07:30", noAppointmentsAfter: "20:00" } },
      { id: "n4", title: "Notfallkontakte", body: "Im Notfall zuerst Anna anrufen, danach den Pflegedienst Sonnenschein. Der Hausnotruf-Knopf hängt neben dem Bett.", tags: ["notfall", "kontakt", "hausnotruf", "anna", "pflegedienst"], source: "Familiennotiz von Anna", updatedAt: now, context: { type: "emergency", firstContact: "Anna Weber" } },
      { id: "n5", title: "Lieblingsessen und Einkauf", body: "Margarete mag Apfelkuchen, Kartoffelsuppe und Kamillentee. Auf der Einkaufsliste stehen fast immer Milch, Brot und Äpfel.", tags: ["essen", "einkauf", "apfelkuchen", "tee", "milch", "brot"], source: "Familiennotiz von Margarete", updatedAt: now, context: { type: "preferences" } },
    ],
    activity: [
      { id: "ac1", actor: "Anna Weber", text: "hat den Tagesplan für heute erstellt.", i18n: { key: "seedPlan" }, at: now, kind: "system" },
      { id: "ac2", actor: "Margarete Weber", text: "hat „Morgens Tabletten einnehmen“ erledigt.", i18n: { key: "seedDone", title: "Morgens Tabletten einnehmen" }, at: now, kind: "task" },
      { id: "ac3", actor: "Pflegedienst Sonnenschein", text: "hat den Besuch für 19:00 Uhr bestätigt.", i18n: { key: "seedVisit", time: "19:00" }, at: now, kind: "appointment" },
    ],
    audit: [],
  };
}

/**
 * Demo-content localization (de/en/ar).
 *
 * The stored state stays canonical German — it is the single source of
 * truth, so task status/sharing/user-created content persist across
 * language switches. These helpers return localized *copies* of the seed
 * content for display. Anything not in the tables (user-created tasks,
 * typed text) is returned unchanged, in whatever language it was typed.
 */
type Localized<T> = Partial<Record<Exclude<Lang, "de">, T>>;

const MEMBER_TEXT: Record<string, Localized<{ name?: string; relation: string }>> = {
  margarete: {
    en: { relation: "Mother / Grandma" },
    ar: { relation: "الأم / الجدة" },
  },
  anna: { en: { relation: "Daughter" }, ar: { relation: "الابنة" } },
  jonas: { en: { relation: "Grandson" }, ar: { relation: "الحفيد" } },
  pflege: {
    en: { name: "Sonnenschein Care Service", relation: "Care partner" },
    ar: { name: "خدمة الرعاية «زوننشاين»", relation: "شريك الرعاية" },
  },
  apotheke: {
    en: { name: "City Pharmacy", relation: "Pharmacy" },
    ar: { name: "صيدلية المدينة", relation: "الصيدلية" },
  },
};

/** Display names for actors/creators that are not personal names. */
const ACTOR_TEXT: Record<string, Localized<string>> = {
  "Pflegedienst Sonnenschein": { en: "Sonnenschein Care Service", ar: "خدمة الرعاية «زوننشاين»" },
  "Stadt-Apotheke": { en: "City Pharmacy", ar: "صيدلية المدينة" },
  "CareCircle Assistent": { en: "CareCircle Assistant", ar: "مساعد CareCircle" },
  Familie: { en: "Family", ar: "العائلة" },
};

export function localizeActor(actor: string, lang: Lang): string {
  if (lang === "de") return actor;
  return ACTOR_TEXT[actor]?.[lang] ?? actor;
}

const TASK_TEXT: Record<string, Localized<{ title: string; description?: string }>> = {
  t1: {
    en: { title: "Take morning tablets", description: "Blood-pressure tablet with a glass of water." },
    ar: { title: "تناول أقراص الصباح", description: "قرص ضغط الدم مع كوب من الماء." },
  },
  t2: {
    en: { title: "Walk in the park", description: "30 minutes, take the rollator, tea afterwards." },
    ar: { title: "نزهة في الحديقة", description: "٣٠ دقيقة، خذي المشاية، وبعدها شاي." },
  },
  t3: {
    en: { title: "Pick up the prescription at the pharmacy" },
    ar: { title: "استلام الوصفة من الصيدلية" },
  },
  t4: {
    en: { title: "Shopping: milk, bread, apples" },
    ar: { title: "التسوق: حليب وخبز وتفاح" },
  },
  t5: {
    en: { title: "Video call with the grandchildren" },
    ar: { title: "مكالمة فيديو مع الأحفاد" },
  },
  t6: {
    en: { title: "Measure and record blood pressure" },
    ar: { title: "قياس ضغط الدم وتسجيله" },
  },
  t7: {
    en: { title: "Gentle movement: 5 minutes of shoulder circles", description: "Gently, while seated. Only as much as feels good." },
    ar: { title: "حركة خفيفة: ٥ دقائق تدوير الكتفين", description: "بلطف أثناء الجلوس. فقط بقدر ما يريحك." },
  },
  t8: {
    en: { title: "Tech help: viewing photos on the phone", description: "Jonas shows step by step how to open the family photos." },
    ar: { title: "مساعدة تقنية: مشاهدة الصور على الهاتف", description: "يشرح يوناس خطوة بخطوة كيفية فتح صور العائلة." },
  },
};

const APPOINTMENT_TEXT: Record<string, Localized<{ title: string; withWhom?: string; location: string; note?: string }>> = {
  a1: {
    en: { title: "GP check-up", location: "Dr. Lehmann's practice, Lindenstraße 12", note: "Bring the medication plan." },
    ar: { title: "فحص عند طبيب الأسرة", location: "عيادة الدكتور ليمان، شارع ليندن 12", note: "خذي خطة الأدوية معك." },
  },
  a2: {
    en: { title: "Physiotherapy", withWhom: "Bewegung Practice", location: "Bewegung Practice, Markt 4" },
    ar: { title: "علاج طبيعي", withWhom: "عيادة الحركة", location: "عيادة الحركة، السوق 4" },
  },
  a3: {
    en: { title: "Jonas' birthday", withWhom: "Weber family", location: "At Anna's home", note: "The cake is ordered." },
    ar: { title: "عيد ميلاد يوناس", withWhom: "عائلة فيبر", location: "في منزل آنا", note: "تم طلب الكعكة." },
  },
};

const NOTE_TEXT: Record<string, Localized<{ title: string; body: string; source: string; tags: string[] }>> = {
  n1: {
    en: {
      title: "Medication plan",
      body: "Margarete takes a blood-pressure tablet in the morning and a stomach tablet in the evening. The City Pharmacy picks up new prescriptions and delivers them to her home.",
      source: "Family note from Anna",
      tags: ["medication", "tablets", "prescription", "pharmacy", "blood pressure"],
    },
    ar: {
      title: "خطة الأدوية",
      body: "تتناول مارغريته قرصًا لضغط الدم في الصباح وقرصًا للمعدة في المساء. تستلم صيدلية المدينة الوصفات الجديدة وتوصلها إلى المنزل.",
      source: "ملاحظة عائلية من آنا",
      tags: ["أدوية", "أقراص", "وصفة", "صيدلية", "ضغط الدم"],
    },
  },
  n2: {
    en: {
      title: "Allergies and notes",
      body: "Allergic to penicillin. Always bring the allergy pass and the medication plan to doctor's appointments.",
      source: "Doctor's letter (family archive)",
      tags: ["allergy", "penicillin", "doctor", "allergy pass"],
    },
    ar: {
      title: "الحساسية وملاحظات",
      body: "حساسية من البنسلين. خذي دائمًا بطاقة الحساسية وخطة الأدوية عند زيارة الطبيب.",
      source: "خطاب الطبيب (أرشيف العائلة)",
      tags: ["حساسية", "بنسلين", "طبيب", "بطاقة الحساسية"],
    },
  },
  n3: {
    en: {
      title: "Daily rhythm",
      body: "Margarete gets up at 7:30, has breakfast in peace and likes a walk before lunch. No appointments after 20:00 — she goes to bed early.",
      source: "Family note from Jonas",
      tags: ["everyday", "walk", "breakfast", "sleep", "rhythm"],
    },
    ar: {
      title: "إيقاع اليوم",
      body: "تستيقظ مارغريته في الساعة 7:30، وتتناول الفطور بهدوء، وتحب النزهة قبل الغداء. لا مواعيد بعد الساعة 20:00، فهي تنام مبكرًا.",
      source: "ملاحظة عائلية من يوناس",
      tags: ["يومي", "نزهة", "فطور", "نوم", "إيقاع"],
    },
  },
  n4: {
    en: {
      title: "Emergency contacts",
      body: "In an emergency, call Anna first, then the Sonnenschein care service. The home emergency button hangs next to the bed.",
      source: "Family note from Anna",
      tags: ["emergency", "contact", "emergency button", "anna", "care service"],
    },
    ar: {
      title: "جهات اتصال الطوارئ",
      body: "في الطوارئ اتصلوا بآنا أولًا، ثم بخدمة الرعاية «زوننشاين». زر نداء الطوارئ المنزلي معلّق بجانب السرير.",
      source: "ملاحظة عائلية من آنا",
      tags: ["طوارئ", "اتصال", "زر الطوارئ", "آنا", "خدمة الرعاية"],
    },
  },
  n5: {
    en: {
      title: "Favourite food and shopping",
      body: "Margarete likes apple cake, potato soup and chamomile tea. Milk, bread and apples are almost always on the shopping list.",
      source: "Family note from Margarete",
      tags: ["food", "shopping", "apple cake", "tea", "milk", "bread"],
    },
    ar: {
      title: "الطعام المفضل والتسوق",
      body: "تحب مارغريته كعكة التفاح وحساء البطاطس وشاي البابونج. الحليب والخبز والتفاح موجودة دائمًا تقريبًا في قائمة التسوق.",
      source: "ملاحظة عائلية من مارغريته",
      tags: ["طعام", "تسوق", "كعكة التفاح", "شاي", "حليب", "خبز"],
    },
  },
};

/** Localized title for a canonical (German) seed task title; user text passes through. */
export function localizeSeedTitle(title: string, lang: Lang): string {
  if (lang === "de") return title;
  const seed = seedState().tasks.find((t) => t.title === title);
  return (seed && TASK_TEXT[seed.id]?.[lang]?.title) || title;
}

export function localizeMember(member: Member, lang: Lang): Member {
  if (lang === "de") return member;
  const text = MEMBER_TEXT[member.id]?.[lang];
  if (!text) return member;
  return { ...member, name: text.name ?? member.name, relation: text.relation };
}

export function localizeTask(task: Task, lang: Lang): Task {
  const createdBy = localizeActor(task.createdBy, lang);
  if (lang === "de") return task;
  const text = TASK_TEXT[task.id]?.[lang];
  if (!text) return { ...task, createdBy };
  return { ...task, title: text.title, description: text.description, createdBy };
}

export function localizeAppointment(appointment: Appointment, lang: Lang): Appointment {
  if (lang === "de") return appointment;
  const text = APPOINTMENT_TEXT[appointment.id]?.[lang];
  if (!text) return appointment;
  return {
    ...appointment,
    title: text.title,
    withWhom: text.withWhom ?? appointment.withWhom,
    location: text.location,
    note: text.note,
  };
}

export function localizeNote(note: FamilyNote, lang: Lang): FamilyNote {
  if (lang === "de") return note;
  const text = NOTE_TEXT[note.id]?.[lang];
  if (!text) return note;
  // Keep the German tags too, so German queries still rank the note.
  return { ...note, title: text.title, body: text.body, source: text.source, tags: [...note.tags, ...text.tags] };
}

const ACTIVITY_TEXT: Record<NonNullable<ActivityEntry["i18n"]>["key"], Record<Lang, (title: string, time: string) => string>> = {
  seedPlan: {
    de: () => "hat den Tagesplan für heute erstellt.",
    en: () => "created today's plan.",
    ar: () => "أنشأ خطة اليوم.",
  },
  seedDone: {
    de: (title) => `hat „${title}“ erledigt.`,
    en: (title) => `completed “${title}”.`,
    ar: (title) => `أنجز «${title}».`,
  },
  seedVisit: {
    de: (_title, time) => `hat den Besuch für ${time} Uhr bestätigt.`,
    en: (_title, time) => `confirmed the visit for ${time}.`,
    ar: (_title, time) => `أكّد الزيارة في الساعة ${time}.`,
  },
  taskCreated: {
    de: (title, time) => `hat die Aufgabe „${title}“ für ${time} Uhr angelegt.`,
    en: (title, time) => `created the task “${title}” for ${time}.`,
    ar: (title, time) => `أنشأ المهمة «${title}» في الساعة ${time}.`,
  },
  taskDone: {
    de: (title) => `hat „${title}“ als erledigt markiert.`,
    en: (title) => `marked “${title}” as done.`,
    ar: (title) => `وضع علامة إنجاز على «${title}».`,
  },
  agentTaskCreated: {
    de: (title) => `hat per Sprachnachricht die Aufgabe „${title}“ angelegt.`,
    en: (title) => `created the task “${title}” from a voice message.`,
    ar: (title) => `أنشأ المهمة «${title}» من رسالة صوتية.`,
  },
  escalated: {
    de: () => "hat eine wichtige Gesundheitsnachricht an Anna und den Pflegedienst eskaliert.",
    en: () => "escalated an important health message to Anna and the care service.",
    ar: () => "صعّد رسالة صحية مهمة إلى آنا وخدمة الرعاية.",
  },
};

export function localizeActivity(entry: ActivityEntry, lang: Lang): ActivityEntry {
  const actor = localizeActor(entry.actor, lang);
  if (!entry.i18n) return { ...entry, actor };
  const title = entry.i18n.title ? localizeSeedTitle(entry.i18n.title, lang) : "";
  return { ...entry, actor, text: ACTIVITY_TEXT[entry.i18n.key][lang](title, entry.i18n.time ?? "") };
}
