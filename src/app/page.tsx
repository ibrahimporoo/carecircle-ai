"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ActivityEntry, Appointment, Member, Priority, Role, Task } from "@/lib/types";

interface DashboardData {
  seniorName: string;
  members: Member[];
  tasks: Task[];
  appointments: Appointment[];
  activity: ActivityEntry[];
}

interface AssistantReply {
  reply: string;
  confidence: number;
  sources: { title: string; source: string }[];
  escalated: boolean;
  provider: string;
  intent: string;
}

const ROLE_LABELS: Record<Role, string> = { SENIOR: "Seniorin", RELATIVE: "Angehörige", PARTNER: "Partner" };
const ROLE_ACTORS: Record<Role, string> = { SENIOR: "Margarete Weber", RELATIVE: "Anna Weber", PARTNER: "Pflegedienst Sonnenschein" };
const PRIORITY_LABELS: Record<Priority, string> = { LOW: "Niedrig", MEDIUM: "Mittel", HIGH: "Wichtig", URGENT: "Dringend" };
const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: "bg-stone-100 text-stone-700",
  MEDIUM: "bg-teal-100 text-teal-900",
  HIGH: "bg-amber-100 text-amber-900",
  URGENT: "bg-red-100 text-red-900",
};

const TOPICS = [
  { name: "Familie", icon: "♥", prompt: "Wann ist der Videoanruf mit den Enkeln?", hint: "Fotos, Nachrichten, Anrufe" },
  { name: "Bewegung", icon: "➤", prompt: "Erinnere mich morgen um 11 Uhr an 5 Minuten Schulterkreisen", hint: "Kleine, sanfte Übungen" },
  { name: "Technik", icon: "?", prompt: "Erkläre mir einfach: Wie sehe ich Fotos auf dem Handy an?", hint: "Einfach erklärt, Schritt für Schritt" },
  { name: "Haushalt", icon: "⌂", prompt: "Erinnere Anna heute um 16 Uhr an den Einkauf: Milch, Brot, Äpfel", hint: "Einkauf und Alltag" },
  { name: "Kultur & Interessen", icon: "✿", prompt: "Was steht diese Woche an Terminen und schönen Dingen an?", hint: "Termine, Musik, Veranstaltungen" },
];

const SUGGESTIONS = [
  "Erinnere Anna morgen um 9 Uhr an das Rezept von der Apotheke",
  "Wann ist der nächste Arzttermin?",
  "Welche Medikamente nimmt Margarete morgens?",
  "Gib mir die Wochenzusammenfassung",
];

export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [role, setRole] = useState<Role>("RELATIVE");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [chat, setChat] = useState<{ from: "user" | "assistant"; text: string; meta?: AssistantReply }[]>([
    { from: "assistant", text: "Guten Tag! Ich helfe beim Tagesplan, erinnere an Termine und Medikamente und erkläre Technik in einfacher Sprache. Was darf ich für Sie tun?" },
  ]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [contextQuery, setContextQuery] = useState("");
  const [contextResults, setContextResults] = useState<{ note: { title: string; body: string; source: string }; score: number }[]>([]);
  const [familyMessages, setFamilyMessages] = useState([
    { author: "Jonas Weber", text: "Oma, hier ist ein Foto vom Ausflug am Sonntag. Wir rufen dich heute Abend an!", kind: "Foto" },
    { author: "Anna Weber", text: "Der Kuchen für Jonas' Geburtstag ist bestellt.", kind: "Nachricht" },
  ]);
  const [newFamilyMessage, setNewFamilyMessage] = useState("");
  const [form, setForm] = useState({ title: "", dueTime: "10:00", assigneeId: "anna", priority: "MEDIUM" as Priority, category: "Alltag", shared: true });

  const load = useCallback(async () => {
    const [dash, sum] = await Promise.all([fetch("/api/tasks"), fetch("/api/summary")]);
    if (dash.ok) setData(await dash.json());
    if (sum.ok) setSummary((await sum.json()).summary);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dash, sum] = await Promise.all([fetch("/api/tasks"), fetch("/api/summary")]);
        if (cancelled) return;
        if (dash.ok) setData(await dash.json());
        if (sum.ok) setSummary((await sum.json()).summary);
      } catch {
        if (!cancelled) setError("Daten konnten nicht geladen werden.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleTasks = useMemo(() => {
    if (!data) return [];
    // Privacy rule: relatives/partners only see what the senior shared.
    return role === "SENIOR" ? data.tasks : data.tasks.filter((t) => t.shared);
  }, [data, role]);

  const nextStep = useMemo(() => visibleTasks.find((t) => t.status === "OPEN"), [visibleTasks]);
  const doneCount = visibleTasks.filter((t) => t.status === "DONE").length;
  const memberName = (id: string) => data?.members.find((m) => m.id === id)?.name ?? id;

  async function toggleTask(task: Task) {
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: task.status === "DONE" ? "OPEN" : "DONE" }),
    });
    load();
  }

  async function toggleShared(task: Task) {
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shared: !task.shared }),
    });
    load();
  }

  async function deleteTask(task: Task) {
    await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    load();
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, createdBy: ROLE_ACTORS[role] }),
    });
    if (!res.ok) {
      setError((await res.json()).error ?? "Aufgabe konnte nicht angelegt werden.");
      return;
    }
    setForm({ ...form, title: "" });
    load();
  }

  async function askAssistant(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    setChat((c) => [...c, { from: "user", text: clean }]);
    setMessage("");
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean, role, actorName: ROLE_ACTORS[role] }),
      });
      const reply = (await res.json()) as AssistantReply;
      setChat((c) => [...c, { from: "assistant", text: reply.reply, meta: reply }]);
      load();
    } catch {
      setChat((c) => [...c, { from: "assistant", text: "Es gab ein technisches Problem. Bitte noch einmal versuchen." }]);
    } finally {
      setBusy(false);
    }
  }

  async function searchContext(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/context?q=${encodeURIComponent(contextQuery)}`);
    if (res.ok) setContextResults((await res.json()).results);
  }

  if (!data) {
    return <main className="mx-auto max-w-5xl p-10 text-xl">CareCircle wird geladen …{error && <p className="mt-4 text-red-800">{error}</p>}</main>;
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="rounded-3xl bg-teal-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-teal-200">CareCircle AI</p>
            <h1 className="mt-2 text-4xl font-bold leading-tight sm:text-5xl">Guten Tag, {data.seniorName}.</h1>
            <p className="mt-3 text-xl text-teal-50">
              Ihr Tag auf einen Blick – mit Familie, Partnern und einem Assistenten, der in einfacher Sprache hilft.
              Sie entscheiden, was andere sehen. Keine Überwachung.
            </p>
          </div>
          <div aria-label="Ansicht wechseln" className="rounded-2xl bg-white/10 p-3">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-teal-100">Ansicht als</p>
            <div className="flex gap-2">
              {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  aria-pressed={role === r}
                  className={`min-h-12 rounded-xl px-4 py-2 text-base font-bold ${role === r ? "bg-white text-teal-950" : "bg-teal-800 text-white hover:bg-teal-700"}`}
                >
                  {ROLE_LABELS[r]}
                </button>
              ))}
            </div>
            <p className="mt-2 max-w-xs text-sm text-teal-100">
              {role === "SENIOR" ? "Sie sehen alles und steuern die Freigaben." : "Sie sehen nur, was Margarete freigegeben hat."}
            </p>
          </div>
        </div>
      </header>

      {nextStep && (
        <section aria-label="Nächster Schritt" className="mt-6 rounded-3xl border-2 border-amber-300 bg-amber-50 p-6 shadow-sm">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-amber-800">Ihr nächster Schritt</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold">{nextStep.title}</h2>
              <p className="mt-1 text-lg text-stone-700">
                Heute um {nextStep.dueTime} Uhr · zuständig: {memberName(nextStep.assigneeId)}
                {nextStep.description ? ` · ${nextStep.description}` : ""}
              </p>
            </div>
            <button onClick={() => toggleTask(nextStep)} className="min-h-14 rounded-2xl bg-teal-800 px-6 py-3 text-lg font-bold text-white hover:bg-teal-700">
              Erledigt ✓
            </button>
          </div>
        </section>
      )}

      <nav aria-label="Themenbereiche" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {TOPICS.map((topic) => (
          <button
            key={topic.name}
            onClick={() => askAssistant(topic.prompt)}
            className="rounded-3xl bg-white p-4 text-left shadow-sm ring-1 ring-stone-200 transition hover:ring-teal-600"
          >
            <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-100 text-xl font-bold text-teal-900">{topic.icon}</span>
            <span className="mt-3 block text-lg font-bold">{topic.name}</span>
            <span className="block text-sm text-stone-600">{topic.hint}</span>
          </button>
        ))}
      </nav>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200 lg:col-span-3" aria-label="Tagesplan">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-3xl font-bold">Tagesplan heute</h2>
              <p className="text-stone-600">{doneCount} von {visibleTasks.length} Aufgaben erledigt</p>
            </div>
            <div className="h-4 w-44 overflow-hidden rounded-full bg-stone-200" aria-label="Fortschritt">
              <div className="h-full bg-teal-700" style={{ width: `${visibleTasks.length ? (doneCount / visibleTasks.length) * 100 : 0}%` }} />
            </div>
          </div>

          <ul className="mt-5 space-y-3">
            {visibleTasks.map((task) => (
              <li key={task.id} className="rounded-2xl border border-stone-200 p-4">
                <div className="flex items-start gap-4">
                  <button
                    onClick={() => toggleTask(task)}
                    aria-label={task.status === "DONE" ? `Aufgabe wieder öffnen: ${task.title}` : `Aufgabe erledigen: ${task.title}`}
                    className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold ${task.status === "DONE" ? "border-teal-700 bg-teal-700 text-white" : "border-teal-700 text-teal-800"}`}
                  >
                    {task.status === "DONE" ? "✓" : ""}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-xl font-bold ${task.status === "DONE" ? "text-stone-500 line-through" : ""}`}>
                      {task.dueTime} Uhr · {task.title}
                    </p>
                    {task.description && <p className="text-stone-600">{task.description}</p>}
                    <p className="mt-1 text-sm text-stone-600">
                      {task.category} · zuständig: {memberName(task.assigneeId)} · angelegt von {task.createdBy}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-sm font-bold ${PRIORITY_STYLES[task.priority]}`}>{PRIORITY_LABELS[task.priority]}</span>
                      <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold text-stone-700">
                        {task.shared ? "Mit Familie geteilt" : "Privat – nur für Margarete"}
                      </span>
                      {role === "SENIOR" && (
                        <button onClick={() => toggleShared(task)} className="rounded-full bg-teal-50 px-3 py-1 text-sm font-bold text-teal-900 ring-1 ring-teal-300 hover:bg-teal-100">
                          {task.shared ? "Freigabe zurücknehmen" : "Mit Familie teilen"}
                        </button>
                      )}
                      <button onClick={() => deleteTask(task)} className="rounded-full px-3 py-1 text-sm font-semibold text-red-800 hover:bg-red-50">
                        Löschen
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={createTask} className="mt-6 rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
            <h3 className="text-xl font-bold">Neue Aufgabe oder Erinnerung</h3>
            {error && <p role="alert" className="mt-2 rounded-xl bg-red-50 p-3 font-semibold text-red-900">{error}</p>}
            <label className="mt-3 block font-semibold">
              Was ist zu tun?
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3}
                placeholder="z. B. Geburtstagskarte für Jonas kaufen"
                className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-lg" />
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <label className="font-semibold">Uhrzeit
                <input type="time" value={form.dueTime} onChange={(e) => setForm({ ...form, dueTime: e.target.value })} required className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2" />
              </label>
              <label className="font-semibold">Zuständig
                <select value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })} className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2">
                  {data.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
              <label className="font-semibold">Priorität
                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })} className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2">
                  {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
                </select>
              </label>
              <label className="font-semibold">Bereich
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2">
                  {["Gesundheit", "Alltag", "Familie", "Termin", "Einkauf", "Bewegung", "Technik", "Haushalt", "Kultur"].map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <label className="mt-3 flex items-center gap-3 font-semibold">
              <input type="checkbox" checked={form.shared} onChange={(e) => setForm({ ...form, shared: e.target.checked })} className="h-6 w-6 accent-teal-800" />
              Mit Familie und Partnern teilen (sonst privat)
            </label>
            <button className="mt-4 min-h-12 rounded-xl bg-teal-800 px-6 py-2 text-lg font-bold text-white hover:bg-teal-700">Aufgabe anlegen</button>
          </form>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200 lg:col-span-2" aria-label="KI-Assistent">
          <h2 className="text-3xl font-bold">Assistent</h2>
          <p className="mt-1 text-stone-600">
            Sprechen oder schreiben Sie einfach los. Der Assistent nutzt nur die Familiennotizen, zeigt seine Quellen
            und stellt <strong>keine medizinische Diagnose</strong>.
          </p>
          <div className="mt-4 max-h-[520px] space-y-3 overflow-y-auto pr-1" aria-live="polite">
            {chat.map((entry, i) => (
              <div key={i} className={entry.from === "user" ? "ml-8 rounded-2xl bg-teal-800 p-4 text-white" : "mr-4 rounded-2xl bg-teal-50 p-4 ring-1 ring-teal-100"}>
                <p className="text-lg">{entry.text}</p>
                {entry.meta && (
                  <div className="mt-3 border-t border-teal-200 pt-2 text-sm text-stone-700">
                    {entry.meta.escalated && <p className="mb-1 rounded-lg bg-red-100 p-2 font-bold text-red-900">An Menschen eskaliert – bitte Anna/Pflegedienst oder 112 kontaktieren.</p>}
                    <p>Sicherheit: {Math.round(entry.meta.confidence * 100)} % · {entry.meta.provider}</p>
                    {entry.meta.sources.length > 0 && (
                      <p>Quellen: {entry.meta.sources.map((s) => `${s.title} (${s.source})`).join(" · ")}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
            {busy && <p className="text-stone-600">Der Assistent denkt nach …</p>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => askAssistant(s)} className="rounded-full bg-stone-100 px-4 py-2 text-left text-base font-semibold hover:bg-teal-100">
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); askAssistant(message); }}
            className="mt-4 flex gap-2"
          >
            <label className="sr-only" htmlFor="assistant-input">Nachricht an den Assistenten</label>
            <input id="assistant-input" value={message} onChange={(e) => setMessage(e.target.value)}
              placeholder="z. B. Erinnere mich morgen um 9 Uhr …"
              className="min-h-14 flex-1 rounded-2xl border border-stone-300 px-4 py-3 text-lg" />
            <button disabled={busy} className="min-h-14 rounded-2xl bg-teal-800 px-6 text-lg font-bold text-white hover:bg-teal-700 disabled:opacity-50">
              Senden
            </button>
          </form>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200" aria-label="Termine">
          <h2 className="text-2xl font-bold">Kommende Termine</h2>
          <ul className="mt-4 space-y-4">
            {data.appointments.map((a) => (
              <li key={a.id} className="border-l-4 border-teal-700 pl-4">
                <p className="text-lg font-bold">{a.title}</p>
                <p className="text-stone-600">{a.date} · {a.time} Uhr · {a.withWhom}</p>
                <p className="text-stone-600">{a.location}{a.note ? ` · ${a.note}` : ""}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-2xl bg-teal-50 p-4">
            <h3 className="font-bold">Wochenüberblick</h3>
            <p className="mt-1">{summary}</p>
          </div>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200" aria-label="Familie">
          <h2 className="text-2xl font-bold">Familie &amp; Generationen</h2>
          <ul className="mt-4 space-y-3">
            {familyMessages.map((m, i) => (
              <li key={i} className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
                {m.kind === "Foto" && (
                  <div aria-hidden className="mb-3 flex h-28 items-end rounded-xl bg-gradient-to-br from-teal-300 via-emerald-200 to-amber-200 p-3 font-bold text-teal-950">
                    Familienfoto · Sonntag
                  </div>
                )}
                <p className="font-bold">{m.author} <span className="text-sm font-semibold text-stone-500">· {m.kind}</span></p>
                <p>{m.text}</p>
              </li>
            ))}
          </ul>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFamilyMessage.trim()) return;
              setFamilyMessages([{ author: ROLE_ACTORS[role], text: newFamilyMessage.trim(), kind: "Nachricht" }, ...familyMessages]);
              setNewFamilyMessage("");
            }}
          >
            <label className="sr-only" htmlFor="family-message">Nachricht an die Familie</label>
            <input id="family-message" value={newFamilyMessage} onChange={(e) => setNewFamilyMessage(e.target.value)}
              placeholder="Nachricht an die Familie …" className="min-h-12 flex-1 rounded-xl border border-stone-300 px-4 py-2" />
            <button className="min-h-12 rounded-xl bg-teal-800 px-5 font-bold text-white hover:bg-teal-700">Teilen</button>
          </form>
          <h3 className="mt-6 font-bold">Wer ist dabei?</h3>
          <ul className="mt-2 space-y-2">
            {data.members.map((m) => (
              <li key={m.id} className="flex items-center gap-3">
                <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 font-bold text-teal-900">{m.initials}</span>
                <span><strong>{m.name}</strong> · {m.relation}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200" aria-label="Familienwissen und Verlauf">
          <h2 className="text-2xl font-bold">Familienwissen</h2>
          <p className="mt-1 text-stone-600">Durchsucht die freigegebenen Notizen. Antworten zeigen immer ihre Quelle.</p>
          <form onSubmit={searchContext} className="mt-3 flex gap-2">
            <label className="sr-only" htmlFor="context-search">Notizen durchsuchen</label>
            <input id="context-search" value={contextQuery} onChange={(e) => setContextQuery(e.target.value)}
              placeholder="z. B. Medikamente, Notfall, Allergie"
              className="min-h-12 flex-1 rounded-xl border border-stone-300 px-4 py-2" />
            <button className="min-h-12 rounded-xl bg-teal-800 px-5 font-bold text-white hover:bg-teal-700">Suchen</button>
          </form>
          <ul className="mt-4 space-y-3">
            {contextResults.map(({ note, score }) => (
              <li key={note.title} className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
                <p className="font-bold">{note.title} <span className="text-sm text-teal-800">· Trefferwert {score}</span></p>
                <p>{note.body}</p>
                <p className="mt-1 text-sm text-stone-600">Quelle: {note.source}</p>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 font-bold">Letzte Aktivitäten</h3>
          <ul className="mt-2 space-y-2 text-stone-700">
            {data.activity.slice(0, 8).map((a) => (
              <li key={a.id}><strong>{a.actor}</strong> {a.text}</li>
            ))}
          </ul>
          <p className="mt-6 rounded-2xl bg-stone-50 p-4 text-sm text-stone-700 ring-1 ring-stone-200">
            <strong>Datenschutz:</strong> Margarete entscheidet pro Eintrag, was Familie und Partner sehen.
            Es gibt keine Standort- oder Verhaltensüberwachung. Jede Assistenten-Aktion wird protokolliert
            (siehe <code>/api/audit</code>).
          </p>
        </section>
      </div>

      <footer className="py-8 text-center text-stone-600">
        CareCircle AI · Demo mit Beispieldaten · Next.js, TypeScript, Prisma/PostgreSQL (pgvector-ready), Vitest
      </footer>
    </main>
  );
}
