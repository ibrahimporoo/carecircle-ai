import type { Lang, Priority, Role } from "@/lib/types";

export type { Lang };

export const LANG_LABELS: Record<Lang, string> = {
  ar: "العربية",
  en: "English",
  de: "Deutsch",
};

/** Parse an untrusted language value (query param / request body). Invalid -> German. */
export function parseLang(value: string | null | undefined): Lang {
  return value === "en" || value === "ar" || value === "de" ? value : "de";
}

/** Manual choice (localStorage) wins; otherwise detect from the browser. Fallback: German. */
export function detectLang(): Lang {
  const saved = window.localStorage.getItem("carecircle-lang");
  if (saved === "de" || saved === "en" || saved === "ar") return saved;
  const nav = (navigator.language || "").toLowerCase();
  if (nav.startsWith("ar")) return "ar";
  if (nav.startsWith("en")) return "en";
  return "de";
}

export interface TopicText {
  name: string;
  hint: string;
  prompt: string;
}

export interface Dict {
  dir: "ltr" | "rtl";
  loading: string;
  loadError: string;
  greeting: string;
  intro: string;
  viewAs: string;
  switchView: string;
  roles: Record<Role, string>;
  seniorHint: string;
  otherHint: string;
  language: string;
  fontSize: string;
  fontNormal: string;
  fontLarge: string;
  fontExtra: string;
  howItWorks: string;
  explainerTitle: string;
  explainerIntro: string;
  dismiss: string;
  services: { icon: string; title: string; text: string }[];
  nextStep: string;
  todayAt: string;
  responsible: string;
  done: string;
  topicsLabel: string;
  topics: TopicText[];
  dayPlan: string;
  tasksDone: string;
  progress: string;
  reopenTask: string;
  completeTask: string;
  createdBy: string;
  priorities: Record<Priority, string>;
  sharedWithFamily: string;
  privateOnly: string;
  revokeSharing: string;
  shareWithFamily: string;
  delete: string;
  newTask: string;
  taskCreateError: string;
  whatToDo: string;
  whatToDoPlaceholder: string;
  time: string;
  assignee: string;
  priority: string;
  category: string;
  categories: Record<string, string>;
  shareCheckbox: string;
  addTask: string;
  assistant: string;
  assistantIntroBefore: string;
  assistantIntroStrong: string;
  assistantIntroAfter: string;
  assistantGreeting: string;
  assistantError: string;
  escalated: string;
  confidence: string;
  sources: string;
  thinking: string;
  suggestions: string[];
  messageLabel: string;
  messagePlaceholder: string;
  send: string;
  appointments: string;
  weekOverview: string;
  family: string;
  familyPhoto: string;
  photoKind: string;
  messageKind: string;
  seedMessages: string[];
  familyMessageLabel: string;
  familyMessagePlaceholder: string;
  share: string;
  whoIsHere: string;
  familyKnowledge: string;
  familyKnowledgeIntro: string;
  searchLabel: string;
  searchPlaceholder: string;
  search: string;
  matchScore: string;
  source: string;
  recentActivity: string;
  privacyTitle: string;
  privacyText: string;
  footer: string;
}

export const DICT: Record<Lang, Dict> = {
  de: {
    dir: "ltr",
    loading: "CareCircle wird geladen …",
    loadError: "Daten konnten nicht geladen werden.",
    greeting: "Guten Tag",
    intro:
      "Ihr Tag auf einen Blick – mit Familie, Partnern und einem Assistenten, der in einfacher Sprache hilft. Sie entscheiden, was andere sehen. Keine Überwachung.",
    viewAs: "Ansicht als",
    switchView: "Ansicht wechseln",
    roles: { SENIOR: "Seniorin", RELATIVE: "Angehörige", PARTNER: "Partner" },
    seniorHint: "Sie sehen alles und steuern die Freigaben.",
    otherHint: "Sie sehen nur, was Margarete freigegeben hat.",
    language: "Sprache",
    fontSize: "Schriftgröße",
    fontNormal: "Normal",
    fontLarge: "Groß",
    fontExtra: "Sehr groß",
    howItWorks: "So funktioniert CareCircle",
    explainerTitle: "Was kann CareCircle für Sie tun?",
    explainerIntro:
      "CareCircle verbindet Seniorinnen und Senioren, ihre Familie und Partner wie Pflegedienst oder Apotheke – ruhig, groß geschrieben und in einfacher Sprache.",
    dismiss: "Verstanden, ausblenden",
    services: [
      { icon: "☀", title: "Tagesplan & Erinnerungen", text: "Medikamente, Termine und Geburtstage an einem Ort – nichts geht verloren." },
      { icon: "➤", title: "Ein nächster Schritt", text: "Statt langer Listen zeigt CareCircle immer nur, was jetzt als Nächstes ansteht." },
      { icon: "♥", title: "Familie & Partner", text: "Fotos, Nachrichten und Aufgaben teilen – Sie entscheiden pro Eintrag, wer was sieht. Keine Überwachung." },
      { icon: "✎", title: "Assistent in einfacher Sprache", text: "Aufgaben per Text anlegen, Antworten aus den Familiennotizen mit Quellen – und im Notfall sofort an Menschen weiterleiten." },
      { icon: "✿", title: "Themen für jeden Tag", text: "Familie, Bewegung, Technik, Haushalt und Kultur – ein Tipp genügt, der Assistent hilft weiter." },
      { icon: "▦", title: "Wochenüberblick", text: "Eine kurze Zusammenfassung der Woche für Sie und Ihre Familie." },
    ],
    nextStep: "Ihr nächster Schritt",
    todayAt: "Heute um",
    responsible: "zuständig",
    done: "Erledigt ✓",
    topicsLabel: "Themenbereiche",
    topics: [
      { name: "Familie", hint: "Fotos, Nachrichten, Anrufe", prompt: "Wann ist der Videoanruf mit den Enkeln?" },
      { name: "Bewegung", hint: "Kleine, sanfte Übungen", prompt: "Erinnere mich morgen um 11 Uhr an 5 Minuten Schulterkreisen" },
      { name: "Technik", hint: "Einfach erklärt, Schritt für Schritt", prompt: "Erkläre mir einfach: Wie sehe ich Fotos auf dem Handy an?" },
      { name: "Haushalt", hint: "Einkauf und Alltag", prompt: "Erinnere Anna heute um 16 Uhr an den Einkauf: Milch, Brot, Äpfel" },
      { name: "Kultur & Interessen", hint: "Termine, Musik, Veranstaltungen", prompt: "Was steht diese Woche an Terminen und schönen Dingen an?" },
    ],
    dayPlan: "Tagesplan heute",
    tasksDone: "Aufgaben erledigt",
    progress: "Fortschritt",
    reopenTask: "Aufgabe wieder öffnen",
    completeTask: "Aufgabe erledigen",
    createdBy: "angelegt von",
    priorities: { LOW: "Niedrig", MEDIUM: "Mittel", HIGH: "Wichtig", URGENT: "Dringend" },
    sharedWithFamily: "Mit Familie geteilt",
    privateOnly: "Privat – nur für Margarete",
    revokeSharing: "Freigabe zurücknehmen",
    shareWithFamily: "Mit Familie teilen",
    delete: "Löschen",
    newTask: "Neue Aufgabe oder Erinnerung",
    taskCreateError: "Aufgabe konnte nicht angelegt werden.",
    whatToDo: "Was ist zu tun?",
    whatToDoPlaceholder: "z. B. Geburtstagskarte für Jonas kaufen",
    time: "Uhrzeit",
    assignee: "Zuständig",
    priority: "Priorität",
    category: "Bereich",
    categories: {
      Gesundheit: "Gesundheit", Alltag: "Alltag", Familie: "Familie", Termin: "Termin",
      Einkauf: "Einkauf", Bewegung: "Bewegung", Technik: "Technik", Haushalt: "Haushalt", Kultur: "Kultur",
    },
    shareCheckbox: "Mit Familie und Partnern teilen (sonst privat)",
    addTask: "Aufgabe anlegen",
    assistant: "Assistent",
    assistantIntroBefore:
      "Sprechen oder schreiben Sie einfach los. Der Assistent nutzt nur die Familiennotizen, zeigt seine Quellen und stellt ",
    assistantIntroStrong: "keine medizinische Diagnose",
    assistantIntroAfter: ".",
    assistantGreeting:
      "Guten Tag! Ich helfe beim Tagesplan, erinnere an Termine und Medikamente und erkläre Technik in einfacher Sprache. Was darf ich für Sie tun?",
    assistantError: "Es gab ein technisches Problem. Bitte noch einmal versuchen.",
    escalated: "An Menschen eskaliert – bitte Anna/Pflegedienst oder 112 kontaktieren.",
    confidence: "Sicherheit",
    sources: "Quellen",
    thinking: "Der Assistent denkt nach …",
    suggestions: [
      "Erinnere Anna morgen um 9 Uhr an das Rezept von der Apotheke",
      "Wann ist der nächste Arzttermin?",
      "Welche Medikamente nimmt Margarete morgens?",
      "Gib mir die Wochenzusammenfassung",
    ],
    messageLabel: "Nachricht an den Assistenten",
    messagePlaceholder: "z. B. Erinnere mich morgen um 9 Uhr …",
    send: "Senden",
    appointments: "Kommende Termine",
    weekOverview: "Wochenüberblick",
    family: "Familie & Generationen",
    familyPhoto: "Familienfoto · Sonntag",
    photoKind: "Foto",
    messageKind: "Nachricht",
    seedMessages: [
      "Oma, hier ist ein Foto vom Ausflug am Sonntag. Wir rufen dich heute Abend an!",
      "Der Kuchen für Jonas' Geburtstag ist bestellt.",
    ],
    familyMessageLabel: "Nachricht an die Familie",
    familyMessagePlaceholder: "Nachricht an die Familie …",
    share: "Teilen",
    whoIsHere: "Wer ist dabei?",
    familyKnowledge: "Familienwissen",
    familyKnowledgeIntro: "Durchsucht die freigegebenen Notizen. Antworten zeigen immer ihre Quelle.",
    searchLabel: "Notizen durchsuchen",
    searchPlaceholder: "z. B. Medikamente, Notfall, Allergie",
    search: "Suchen",
    matchScore: "Trefferwert",
    source: "Quelle",
    recentActivity: "Letzte Aktivitäten",
    privacyTitle: "Datenschutz:",
    privacyText:
      "Margarete entscheidet pro Eintrag, was Familie und Partner sehen. Es gibt keine Standort- oder Verhaltensüberwachung. Jede Assistenten-Aktion wird protokolliert (siehe /api/audit).",
    footer: "CareCircle AI · Demo mit Beispieldaten · Next.js, TypeScript, Prisma/PostgreSQL (pgvector-ready), Vitest",
  },
  en: {
    dir: "ltr",
    loading: "Loading CareCircle …",
    loadError: "The data could not be loaded.",
    greeting: "Hello",
    intro:
      "Your day at a glance – with family, partners and an assistant who helps in plain language. You decide what others see. No monitoring.",
    viewAs: "View as",
    switchView: "Switch view",
    roles: { SENIOR: "Senior", RELATIVE: "Family", PARTNER: "Partner" },
    seniorHint: "You see everything and control what is shared.",
    otherHint: "You only see what Margarete has shared.",
    language: "Language",
    fontSize: "Text size",
    fontNormal: "Normal",
    fontLarge: "Large",
    fontExtra: "Extra large",
    howItWorks: "How CareCircle works",
    explainerTitle: "What can CareCircle do for you?",
    explainerIntro:
      "CareCircle connects seniors, their family and partners such as a care service or pharmacy – calm, in large type and plain language.",
    dismiss: "Got it, hide this",
    services: [
      { icon: "☀", title: "Daily plan & reminders", text: "Medication, appointments and birthdays in one place – nothing gets lost." },
      { icon: "➤", title: "One next step", text: "Instead of long lists, CareCircle always shows only what comes next." },
      { icon: "♥", title: "Family & partners", text: "Share photos, messages and tasks – you decide for each item who sees it. No monitoring." },
      { icon: "✎", title: "Assistant in plain language", text: "Create tasks by text, get answers from family notes with sources – and in an emergency it alerts people right away." },
      { icon: "✿", title: "Topics for every day", text: "Family, movement, technology, household and culture – one tap and the assistant helps." },
      { icon: "▦", title: "Weekly summary", text: "A short summary of the week for you and your family." },
    ],
    nextStep: "Your next step",
    todayAt: "Today at",
    responsible: "responsible",
    done: "Done ✓",
    topicsLabel: "Topic areas",
    topics: [
      { name: "Family", hint: "Photos, messages, calls", prompt: "Wann ist der Videoanruf mit den Enkeln?" },
      { name: "Movement", hint: "Small, gentle exercises", prompt: "Erinnere mich morgen um 11 Uhr an 5 Minuten Schulterkreisen" },
      { name: "Technology", hint: "Explained simply, step by step", prompt: "Erkläre mir einfach: Wie sehe ich Fotos auf dem Handy an?" },
      { name: "Household", hint: "Shopping and everyday life", prompt: "Erinnere Anna heute um 16 Uhr an den Einkauf: Milch, Brot, Äpfel" },
      { name: "Culture & interests", hint: "Appointments, music, events", prompt: "Was steht diese Woche an Terminen und schönen Dingen an?" },
    ],
    dayPlan: "Today's plan",
    tasksDone: "tasks done",
    progress: "Progress",
    reopenTask: "Reopen task",
    completeTask: "Complete task",
    createdBy: "created by",
    priorities: { LOW: "Low", MEDIUM: "Medium", HIGH: "Important", URGENT: "Urgent" },
    sharedWithFamily: "Shared with family",
    privateOnly: "Private – only for Margarete",
    revokeSharing: "Stop sharing",
    shareWithFamily: "Share with family",
    delete: "Delete",
    newTask: "New task or reminder",
    taskCreateError: "The task could not be created.",
    whatToDo: "What needs to be done?",
    whatToDoPlaceholder: "e.g. Buy a birthday card for Jonas",
    time: "Time",
    assignee: "Responsible",
    priority: "Priority",
    category: "Area",
    categories: {
      Gesundheit: "Health", Alltag: "Everyday", Familie: "Family", Termin: "Appointment",
      Einkauf: "Shopping", Bewegung: "Movement", Technik: "Technology", Haushalt: "Household", Kultur: "Culture",
    },
    shareCheckbox: "Share with family and partners (otherwise private)",
    addTask: "Add task",
    assistant: "Assistant",
    assistantIntroBefore:
      "Just speak or write. The assistant only uses the family notes, shows its sources and makes ",
    assistantIntroStrong: "no medical diagnosis",
    assistantIntroAfter: ".",
    assistantGreeting:
      "Hello! I help with the daily plan, remind you about appointments and medication, and explain technology in plain language. What can I do for you?",
    assistantError: "There was a technical problem. Please try again.",
    escalated: "Escalated to people – please contact Anna / the care service or 112.",
    confidence: "Confidence",
    sources: "Sources",
    thinking: "The assistant is thinking …",
    suggestions: [
      "Erinnere Anna morgen um 9 Uhr an das Rezept von der Apotheke",
      "Wann ist der nächste Arzttermin?",
      "Welche Medikamente nimmt Margarete morgens?",
      "Gib mir die Wochenzusammenfassung",
    ],
    messageLabel: "Message to the assistant",
    messagePlaceholder: "e.g. Remind me tomorrow at 9 … (German works best)",
    send: "Send",
    appointments: "Upcoming appointments",
    weekOverview: "Weekly overview",
    family: "Family & generations",
    familyPhoto: "Family photo · Sunday",
    photoKind: "Photo",
    messageKind: "Message",
    seedMessages: [
      "Grandma, here is a photo from Sunday's trip. We will call you tonight!",
      "The cake for Jonas' birthday is ordered.",
    ],
    familyMessageLabel: "Message to the family",
    familyMessagePlaceholder: "Message to the family …",
    share: "Share",
    whoIsHere: "Who is here?",
    familyKnowledge: "Family knowledge",
    familyKnowledgeIntro: "Searches the shared notes. Answers always show their source.",
    searchLabel: "Search notes",
    searchPlaceholder: "e.g. medication, emergency, allergy",
    search: "Search",
    matchScore: "match score",
    source: "Source",
    recentActivity: "Recent activity",
    privacyTitle: "Privacy:",
    privacyText:
      "Margarete decides for each item what family and partners see. There is no location or behaviour monitoring. Every assistant action is logged (see /api/audit).",
    footer: "CareCircle AI · Demo with sample data · Next.js, TypeScript, Prisma/PostgreSQL (pgvector-ready), Vitest",
  },
  ar: {
    dir: "rtl",
    loading: "جارٍ تحميل CareCircle …",
    loadError: "تعذّر تحميل البيانات.",
    greeting: "أهلاً بك",
    intro:
      "يومك في نظرة واحدة – مع العائلة والشركاء ومساعد يساعدك بلغة بسيطة. أنت من يقرر ما يراه الآخرون. لا توجد أي مراقبة.",
    viewAs: "العرض بصفة",
    switchView: "تبديل العرض",
    roles: { SENIOR: "كبيرة السن", RELATIVE: "العائلة", PARTNER: "الشريك" },
    seniorHint: "ترين كل شيء وتتحكمين في ما تتم مشاركته.",
    otherHint: "ترى فقط ما شاركته مارغريته.",
    language: "اللغة",
    fontSize: "حجم الخط",
    fontNormal: "عادي",
    fontLarge: "كبير",
    fontExtra: "كبير جدًا",
    howItWorks: "كيف يعمل CareCircle؟",
    explainerTitle: "ماذا يستطيع CareCircle أن يقدّم لك؟",
    explainerIntro:
      "يربط CareCircle كبار السن بعائلاتهم وشركائهم مثل خدمة الرعاية أو الصيدلية – بهدوء، وبخط كبير، وبلغة بسيطة.",
    dismiss: "فهمت، إخفاء",
    services: [
      { icon: "☀", title: "خطة اليوم والتذكيرات", text: "الأدوية والمواعيد وأعياد الميلاد في مكان واحد – لا يضيع شيء." },
      { icon: "➤", title: "خطوة تالية واحدة", text: "بدل القوائم الطويلة، يعرض CareCircle دائمًا ما يأتي الآن فقط." },
      { icon: "♥", title: "العائلة والشركاء", text: "شارك الصور والرسائل والمهام – وأنت تقرر لكل عنصر من يراه. لا توجد مراقبة." },
      { icon: "✎", title: "مساعد بلغة بسيطة", text: "أنشئ المهام بالكتابة، واحصل على إجابات من ملاحظات العائلة مع المصادر – وفي الطوارئ يتواصل مع البشر فورًا." },
      { icon: "✿", title: "موضوعات لكل يوم", text: "العائلة والحركة والتقنية والمنزل والثقافة – ضغطة واحدة والمساعد يساعدك." },
      { icon: "▦", title: "ملخص الأسبوع", text: "ملخص قصير للأسبوع لك ولعائلتك." },
    ],
    nextStep: "خطوتك التالية",
    todayAt: "اليوم في الساعة",
    responsible: "المسؤول",
    done: "تم ✓",
    topicsLabel: "الموضوعات",
    topics: [
      { name: "العائلة", hint: "صور ورسائل ومكالمات", prompt: "Wann ist der Videoanruf mit den Enkeln?" },
      { name: "الحركة", hint: "تمارين صغيرة ولطيفة", prompt: "Erinnere mich morgen um 11 Uhr an 5 Minuten Schulterkreisen" },
      { name: "التقنية", hint: "شرح بسيط خطوة بخطوة", prompt: "Erkläre mir einfach: Wie sehe ich Fotos auf dem Handy an?" },
      { name: "المنزل", hint: "التسوق والحياة اليومية", prompt: "Erinnere Anna heute um 16 Uhr an den Einkauf: Milch, Brot, Äpfel" },
      { name: "الثقافة والاهتمامات", hint: "مواعيد وموسيقى وفعاليات", prompt: "Was steht diese Woche an Terminen und schönen Dingen an?" },
    ],
    dayPlan: "خطة اليوم",
    tasksDone: "مهام منجزة",
    progress: "التقدّم",
    reopenTask: "إعادة فتح المهمة",
    completeTask: "إنجاز المهمة",
    createdBy: "أُنشئت بواسطة",
    priorities: { LOW: "منخفضة", MEDIUM: "متوسطة", HIGH: "مهمة", URGENT: "عاجلة" },
    sharedWithFamily: "مشاركة مع العائلة",
    privateOnly: "خاصة – لمارغريته فقط",
    revokeSharing: "إلغاء المشاركة",
    shareWithFamily: "مشاركة مع العائلة",
    delete: "حذف",
    newTask: "مهمة أو تذكير جديد",
    taskCreateError: "تعذّر إنشاء المهمة.",
    whatToDo: "ما المطلوب؟",
    whatToDoPlaceholder: "مثال: شراء بطاقة عيد ميلاد ليوناس",
    time: "الوقت",
    assignee: "المسؤول",
    priority: "الأولوية",
    category: "المجال",
    categories: {
      Gesundheit: "الصحة", Alltag: "اليومي", Familie: "العائلة", Termin: "موعد",
      Einkauf: "التسوق", Bewegung: "الحركة", Technik: "التقنية", Haushalt: "المنزل", Kultur: "الثقافة",
    },
    shareCheckbox: "مشاركة مع العائلة والشركاء (وإلا فهي خاصة)",
    addTask: "إضافة المهمة",
    assistant: "المساعد",
    assistantIntroBefore:
      "تحدّث أو اكتب ببساطة. يستخدم المساعد ملاحظات العائلة فقط، ويعرض مصادره، ولا يقدّم ",
    assistantIntroStrong: "أي تشخيص طبي",
    assistantIntroAfter: ".",
    assistantGreeting:
      "أهلاً بك! أساعدك في خطة اليوم، وأذكّرك بالمواعيد والأدوية، وأشرح التقنية بلغة بسيطة. كيف أستطيع مساعدتك؟",
    assistantError: "حدثت مشكلة تقنية. حاول مرة أخرى من فضلك.",
    escalated: "تم التصعيد إلى البشر – تواصل مع آنا أو خدمة الرعاية أو 112.",
    confidence: "الثقة",
    sources: "المصادر",
    thinking: "المساعد يفكّر …",
    suggestions: [
      "Erinnere Anna morgen um 9 Uhr an das Rezept von der Apotheke",
      "Wann ist der nächste Arzttermin?",
      "Welche Medikamente nimmt Margarete morgens?",
      "Gib mir die Wochenzusammenfassung",
    ],
    messageLabel: "رسالة إلى المساعد",
    messagePlaceholder: "مثال: ذكّرني غدًا في الساعة 9 … (الألمانية تعمل بشكل أفضل)",
    send: "إرسال",
    appointments: "المواعيد القادمة",
    weekOverview: "نظرة على الأسبوع",
    family: "العائلة والأجيال",
    familyPhoto: "صورة عائلية · الأحد",
    photoKind: "صورة",
    messageKind: "رسالة",
    seedMessages: [
      "جدتي، هذه صورة من رحلة الأحد. سنتصل بك هذا المساء!",
      "تم طلب كعكة عيد ميلاد يوناس.",
    ],
    familyMessageLabel: "رسالة إلى العائلة",
    familyMessagePlaceholder: "رسالة إلى العائلة …",
    share: "مشاركة",
    whoIsHere: "من الموجود؟",
    familyKnowledge: "معرفة العائلة",
    familyKnowledgeIntro: "يبحث في الملاحظات المشاركة. الإجابات تعرض دائمًا مصدرها.",
    searchLabel: "البحث في الملاحظات",
    searchPlaceholder: "مثال: أدوية، طوارئ، حساسية",
    search: "بحث",
    matchScore: "درجة التطابق",
    source: "المصدر",
    recentActivity: "النشاط الأخير",
    privacyTitle: "الخصوصية:",
    privacyText:
      "تقرر مارغريته لكل عنصر ما تراه العائلة والشركاء. لا توجد مراقبة للموقع أو السلوك. كل إجراء للمساعد يُسجَّل (انظر /api/audit).",
    footer: "CareCircle AI · نسخة تجريبية ببيانات نموذجية · Next.js, TypeScript, Prisma/PostgreSQL (pgvector-ready), Vitest",
  },
};
