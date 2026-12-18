"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ActivityEntry, Appointment, Member, Priority, Role, Task } from "@/lib/types";
import { DICT, LANG_LABELS, detectLang, type Lang } from "@/lib/i18n";
import {
  ActivityIcon,
  BellIcon,
  BookIcon,
  CalendarIcon,
  CheckIcon,
  CompassIcon,
  GlobeIcon,
  HeartIcon,
  HomeIcon,
  ListIcon,
  MessageIcon,
  MusicIcon,
  ShieldIcon,
  SmartphoneIcon,
  SparklesIcon,
  SunIcon,
  UsersIcon,
} from "@/components/icons";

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

const ROLE_ACTORS: Record<Role, string> = { SENIOR: "Margarete Weber", RELATIVE: "Anna Weber", PARTNER: "Pflegedienst Sonnenschein" };
const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: "bg-stone-100 text-stone-700",
  MEDIUM: "bg-teal-100 text-teal-900",
  HIGH: "bg-amber-100 text-amber-900",
  URGENT: "bg-red-100 text-red-900",
};
const TOPIC_ICONS = [UsersIcon, ActivityIcon, SmartphoneIcon, HomeIcon, MusicIcon];
const SERVICE_ICONS = [SunIcon, CompassIcon, HeartIcon, MessageIcon, SparklesIcon, CalendarIcon];
const CATEGORIES = ["Gesundheit", "Alltag", "Familie", "Termin", "Einkauf", "Bewegung", "Technik", "Haushalt", "Kultur"];

type FontScale = "normal" | "large" | "extra";
const FONT_PX: Record<FontScale, string> = { normal: "16px", large: "18px", extra: "21px" };

export default function Home() {
  const [lang, setLang] = useState<Lang>("de");
  const [fontScale, setFontScale] = useState<FontScale>("large");
  const [showExplainer, setShowExplainer] = useState(true);
  const t = DICT[lang];

  const [data, setData] = useState<DashboardData | null>(null);
  const [role, setRole] = useState<Role>("RELATIVE");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [chat, setChat] = useState<{ from: "user" | "assistant"; text: string; meta?: AssistantReply; seed?: boolean }[]>([
    { from: "assistant", text: DICT.de.assistantGreeting, seed: true },
  ]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [contextQuery, setContextQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);
  const [contextResults, setContextResults] = useState<{ note: { title: string; body: string; source: string }; score: number }[]>([]);
  const [familyMessages, setFamilyMessages] = useState<{ author: string; text: string; kind: "photo" | "message"; seedIndex?: number }[]>([
    { author: "Jonas Weber", text: "", kind: "photo", seedIndex: 0 },
    { author: "Anna Weber", text: "", kind: "message", seedIndex: 1 },
  ]);
  const [newFamilyMessage, setNewFamilyMessage] = useState("");
  const [form, setForm] = useState({ title: "", dueTime: "10:00", assigneeId: "anna", priority: "MEDIUM" as Priority, category: "Alltag", shared: true });

  // Language, font size and explainer preferences (localStorage + browser detection).
  useEffect(() => {
    // One-time read of browser-only preferences after mount (avoids SSR hydration mismatch).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLang(detectLang());
    const savedFont = window.localStorage.getItem("carecircle-font");
    if (savedFont === "normal" || savedFont === "large" || savedFont === "extra") setFontScale(savedFont);
    if (window.localStorage.getItem("carecircle-explainer-dismissed") === "1") setShowExplainer(false);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
  }, [lang, t.dir]);

  useEffect(() => {
    document.documentElement.style.fontSize = FONT_PX[fontScale];
  }, [fontScale]);

  function chooseLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem("carecircle-lang", next);
  }

  function chooseFont(next: FontScale) {
    setFontScale(next);
    window.localStorage.setItem("carecircle-font", next);
  }

  function dismissExplainer() {
    setShowExplainer(false);
    window.localStorage.setItem("carecircle-explainer-dismissed", "1");
  }

  // Content (tasks, appointments, summary, activity, notes) is localized
  // server-side via ?lang=; refetch whenever the language changes.
  const load = useCallback(async () => {
    const [dash, sum] = await Promise.all([
      fetch(`/api/tasks?lang=${lang}`),
      fetch(`/api/summary?lang=${lang}`),
    ]);
    if (dash.ok) setData(await dash.json());
    if (sum.ok) setSummary((await sum.json()).summary);
  }, [lang]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dash, sum] = await Promise.all([
          fetch(`/api/tasks?lang=${lang}`),
          fetch(`/api/summary?lang=${lang}`),
        ]);
        if (cancelled) return;
        if (dash.ok) setData(await dash.json());
        if (sum.ok) setSummary((await sum.json()).summary);
      } catch {
        if (!cancelled) setError(DICT[lang].loadError);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lang]);

  const visibleTasks = useMemo(() => {
    if (!data) return [];
    // Privacy rule: relatives/partners only see what the senior shared.
    return role === "SENIOR" ? data.tasks : data.tasks.filter((task) => task.shared);
  }, [data, role]);

  const nextStep = useMemo(() => visibleTasks.find((task) => task.status === "OPEN"), [visibleTasks]);
  const doneCount = visibleTasks.filter((task) => task.status === "DONE").length;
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
      setError(t.taskCreateError);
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
        body: JSON.stringify({ message: clean, role, actorName: ROLE_ACTORS[role], lang }),
      });
      const reply = (await res.json()) as AssistantReply;
      setChat((c) => [...c, { from: "assistant", text: reply.reply, meta: reply }]);
      load();
    } catch {
      setChat((c) => [...c, { from: "assistant", text: t.assistantError }]);
    } finally {
      setBusy(false);
    }
  }

  const fetchContext = useCallback(
    async (query: string) => {
      const res = await fetch(`/api/context?q=${encodeURIComponent(query)}&lang=${lang}`);
      if (res.ok) setContextResults((await res.json()).results);
    },
    [lang],
  );

  async function searchContext(e: React.FormEvent) {
    e.preventDefault();
    setSubmittedQuery(contextQuery);
    fetchContext(contextQuery);
  }

  useEffect(() => {
    // Re-run the last context search in the newly selected language.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (submittedQuery !== null) fetchContext(submittedQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  if (!data) {
    return <main className="mx-auto max-w-5xl p-10 text-xl">{t.loading}{error && <p className="mt-4 text-red-800">{error}</p>}</main>;
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="rounded-3xl bg-teal-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-teal-200"><HeartIcon className="h-5 w-5" /> CareCircle AI</p>
            <h1 className="mt-2 text-4xl font-bold leading-tight sm:text-5xl">{t.greeting}, {data.seniorName}.</h1>
            <p className="mt-3 text-xl text-teal-50">{t.intro}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div aria-label={t.language} className="flex items-center gap-1 rounded-2xl bg-white/10 p-1.5">
                <span className="flex items-center gap-1.5 px-2 text-sm font-semibold text-teal-100"><GlobeIcon className="h-5 w-5" />{t.language}</span>
                {(["ar", "en", "de"] as Lang[]).map((l) => (
                  <button
                    key={l}
                    onClick={() => chooseLang(l)}
                    aria-pressed={lang === l}
                    className={`min-h-11 rounded-xl px-3 py-1.5 text-base font-bold ${lang === l ? "bg-white text-teal-950" : "text-white hover:bg-teal-800"}`}
                  >
                    {LANG_LABELS[l]}
                  </button>
                ))}
              </div>
              <div aria-label={t.fontSize} className="flex items-center gap-1 rounded-2xl bg-white/10 p-1.5">
                <span className="px-2 text-sm font-semibold text-teal-100">{t.fontSize}</span>
                {(
                  [
                    ["normal", "A−", t.fontNormal],
                    ["large", "A", t.fontLarge],
                    ["extra", "A+", t.fontExtra],
                  ] as [FontScale, string, string][]
                ).map(([scale, label, aria]) => (
                  <button
                    key={scale}
                    onClick={() => chooseFont(scale)}
                    aria-pressed={fontScale === scale}
                    aria-label={`${t.fontSize}: ${aria}`}
                    className={`min-h-11 rounded-xl px-3 py-1.5 font-bold ${scale === "normal" ? "text-sm" : scale === "extra" ? "text-xl" : "text-base"} ${fontScale === scale ? "bg-white text-teal-950" : "text-white hover:bg-teal-800"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {!showExplainer && (
                <button onClick={() => setShowExplainer(true)} className="min-h-11 rounded-2xl bg-white/10 px-4 py-2 text-base font-bold text-white hover:bg-teal-800">
                  {t.howItWorks}
                </button>
              )}
            </div>
          </div>
          <div aria-label={t.switchView} className="rounded-2xl bg-white/10 p-3">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-teal-100">{t.viewAs}</p>
            <div className="flex gap-2">
              {(Object.keys(t.roles) as Role[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  aria-pressed={role === r}
                  className={`min-h-12 rounded-xl px-4 py-2 text-base font-bold ${role === r ? "bg-white text-teal-950" : "bg-teal-800 text-white hover:bg-teal-700"}`}
                >
                  {t.roles[r]}
                </button>
              ))}
            </div>
            <p className="mt-2 max-w-xs text-sm text-teal-100">{role === "SENIOR" ? t.seniorHint : t.otherHint}</p>
          </div>
        </div>
      </header>

      {showExplainer && (
        <section aria-label={t.howItWorks} className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-teal-200 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <h2 className="text-3xl font-bold">{t.explainerTitle}</h2>
              <p className="mt-2 text-lg text-stone-700">{t.explainerIntro}</p>
            </div>
            <button onClick={dismissExplainer} className="min-h-12 shrink-0 rounded-xl bg-teal-800 px-5 py-2 text-base font-bold text-white hover:bg-teal-700">
              {t.dismiss}
            </button>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {t.services.map((service, i) => {
              const ServiceIcon = SERVICE_ICONS[i] ?? HeartIcon;
              return (
              <article key={service.title} className="rounded-2xl bg-teal-50 p-4 ring-1 ring-teal-100">
                <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-teal-900 ring-1 ring-teal-200">
                  <ServiceIcon className="h-6 w-6" />
                </span>
                <h3 className="mt-3 text-lg font-bold">{service.title}</h3>
                <p className="mt-1 text-stone-700">{service.text}</p>
              </article>
              );
            })}
          </div>
        </section>
      )}

      {nextStep && (
        <section aria-label={t.nextStep} className="mt-6 rounded-3xl border-2 border-amber-300 bg-amber-50 p-6 shadow-sm">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-amber-800"><BellIcon className="h-5 w-5" />{t.nextStep}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold">{nextStep.title}</h2>
              <p className="mt-1 text-lg text-stone-700">
                {t.todayAt} {nextStep.dueTime} · {t.responsible}: {memberName(nextStep.assigneeId)}
                {nextStep.description ? ` · ${nextStep.description}` : ""}
              </p>
            </div>
            <button onClick={() => toggleTask(nextStep)} className="flex min-h-14 items-center gap-2 rounded-2xl bg-teal-800 px-6 py-3 text-lg font-bold text-white hover:bg-teal-700">
              <CheckIcon className="h-6 w-6" />{t.done}
            </button>
          </div>
        </section>
      )}

      <nav aria-label={t.topicsLabel} className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {t.topics.map((topic, i) => {
          const TopicIcon = TOPIC_ICONS[i] ?? HeartIcon;
          return (
          <button
            key={topic.name}
            onClick={() => askAssistant(topic.prompt)}
            className="rounded-3xl bg-white p-4 text-start shadow-sm ring-1 ring-stone-200 transition hover:ring-teal-600"
          >
            <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-100 text-teal-900"><TopicIcon className="h-6 w-6" /></span>
            <span className="mt-3 block text-lg font-bold">{topic.name}</span>
            <span className="block text-sm text-stone-600">{topic.hint}</span>
          </button>
          );
        })}
      </nav>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200 lg:col-span-3" aria-label={t.dayPlan}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2.5 text-3xl font-bold"><ListIcon className="h-8 w-8 text-teal-800" />{t.dayPlan}</h2>
              <p className="text-stone-600">{doneCount} / {visibleTasks.length} {t.tasksDone}</p>
            </div>
            <div className="h-4 w-44 overflow-hidden rounded-full bg-stone-200" aria-label={t.progress}>
              <div className="h-full bg-teal-700" style={{ width: `${visibleTasks.length ? (doneCount / visibleTasks.length) * 100 : 0}%` }} />
            </div>
          </div>

          <ul className="mt-5 space-y-3">
            {visibleTasks.map((task) => (
              <li key={task.id} className="rounded-2xl border border-stone-200 p-4">
                <div className="flex items-start gap-4">
                  <button
                    onClick={() => toggleTask(task)}
                    aria-label={`${task.status === "DONE" ? t.reopenTask : t.completeTask}: ${task.title}`}
                    className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold ${task.status === "DONE" ? "border-teal-700 bg-teal-700 text-white" : "border-teal-700 text-teal-800"}`}
                  >
                    {task.status === "DONE" ? <CheckIcon className="h-5 w-5" /> : null}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-xl font-bold ${task.status === "DONE" ? "text-stone-500 line-through" : ""}`}>
                      {task.dueTime} · {task.title}
                    </p>
                    {task.description && <p className="text-stone-600">{task.description}</p>}
                    <p className="mt-1 text-sm text-stone-600">
                      {t.categories[task.category] ?? task.category} · {t.responsible}: {memberName(task.assigneeId)} · {t.createdBy} {task.createdBy}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-sm font-bold ${PRIORITY_STYLES[task.priority]}`}>{t.priorities[task.priority]}</span>
                      <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold text-stone-700">
                        {task.shared ? t.sharedWithFamily : t.privateOnly}
                      </span>
                      {role === "SENIOR" && (
                        <button onClick={() => toggleShared(task)} className="rounded-full bg-teal-50 px-3 py-1 text-sm font-bold text-teal-900 ring-1 ring-teal-300 hover:bg-teal-100">
                          {task.shared ? t.revokeSharing : t.shareWithFamily}
                        </button>
                      )}
                      <button onClick={() => deleteTask(task)} className="rounded-full px-3 py-1 text-sm font-semibold text-red-800 hover:bg-red-50">
                        {t.delete}
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={createTask} className="mt-6 rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
            <h3 className="text-xl font-bold">{t.newTask}</h3>
            {error && <p role="alert" className="mt-2 rounded-xl bg-red-50 p-3 font-semibold text-red-900">{error}</p>}
            <label className="mt-3 block font-semibold">
              {t.whatToDo}
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3}
                placeholder={t.whatToDoPlaceholder}
                className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-lg" />
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <label className="font-semibold">{t.time}
                <input type="time" value={form.dueTime} onChange={(e) => setForm({ ...form, dueTime: e.target.value })} required className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2" />
              </label>
              <label className="font-semibold">{t.assignee}
                <select value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })} className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2">
                  {data.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
              <label className="font-semibold">{t.priority}
                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })} className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2">
                  {(Object.keys(t.priorities) as Priority[]).map((p) => <option key={p} value={p}>{t.priorities[p]}</option>)}
                </select>
              </label>
              <label className="font-semibold">{t.category}
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{t.categories[c] ?? c}</option>)}
                </select>
              </label>
            </div>
            <label className="mt-3 flex items-center gap-3 font-semibold">
              <input type="checkbox" checked={form.shared} onChange={(e) => setForm({ ...form, shared: e.target.checked })} className="h-6 w-6 accent-teal-800" />
              {t.shareCheckbox}
            </label>
            <button className="mt-4 min-h-12 rounded-xl bg-teal-800 px-6 py-2 text-lg font-bold text-white hover:bg-teal-700">{t.addTask}</button>
          </form>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200 lg:col-span-2" aria-label={t.assistant}>
          <h2 className="flex items-center gap-2.5 text-3xl font-bold"><MessageIcon className="h-8 w-8 text-teal-800" />{t.assistant}</h2>
          <p className="mt-1 text-stone-600">
            {t.assistantIntroBefore}<strong>{t.assistantIntroStrong}</strong>{t.assistantIntroAfter}
          </p>
          <div className="mt-4 max-h-[520px] space-y-3 overflow-y-auto pe-1" aria-live="polite">
            {chat.map((entry, i) => (
              <div key={i} className={entry.from === "user" ? "ms-8 rounded-2xl bg-teal-800 p-4 text-white" : "me-4 rounded-2xl bg-teal-50 p-4 ring-1 ring-teal-100"}>
                <p className="text-lg">{entry.seed ? t.assistantGreeting : entry.text}</p>
                {entry.meta && (
                  <div className="mt-3 border-t border-teal-200 pt-2 text-sm text-stone-700">
                    {entry.meta.escalated && <p className="mb-1 rounded-lg bg-red-100 p-2 font-bold text-red-900">{t.escalated}</p>}
                    <p>{t.confidence}: {Math.round(entry.meta.confidence * 100)} % · {entry.meta.provider}</p>
                    {entry.meta.sources.length > 0 && (
                      <p>{t.sources}: {entry.meta.sources.map((s) => `${s.title} (${s.source})`).join(" · ")}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
            {busy && <p className="text-stone-600">{t.thinking}</p>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {t.suggestions.map((s) => (
              <button key={s} onClick={() => askAssistant(s)} className="rounded-full bg-stone-100 px-4 py-2 text-start text-base font-semibold hover:bg-teal-100">
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); askAssistant(message); }}
            className="mt-4 flex gap-2"
          >
            <label className="sr-only" htmlFor="assistant-input">{t.messageLabel}</label>
            <input id="assistant-input" value={message} onChange={(e) => setMessage(e.target.value)}
              placeholder={t.messagePlaceholder}
              className="min-h-14 flex-1 rounded-2xl border border-stone-300 px-4 py-3 text-lg" />
            <button disabled={busy} className="min-h-14 rounded-2xl bg-teal-800 px-6 text-lg font-bold text-white hover:bg-teal-700 disabled:opacity-50">
              {t.send}
            </button>
          </form>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200" aria-label={t.appointments}>
          <h2 className="flex items-center gap-2.5 text-2xl font-bold"><CalendarIcon className="h-7 w-7 text-teal-800" />{t.appointments}</h2>
          <ul className="mt-4 space-y-4">
            {data.appointments.map((a) => (
              <li key={a.id} className="border-s-4 border-teal-700 ps-4">
                <p className="text-lg font-bold">{a.title}</p>
                <p className="text-stone-600">
                      {new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : lang === "en" ? "en-GB" : "de-DE", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      }).format(new Date(`${a.date}T00:00:00`))}{" "}
                      · {a.time} · {a.withWhom}
                    </p>
                <p className="text-stone-600">{a.location}{a.note ? ` · ${a.note}` : ""}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-2xl bg-teal-50 p-4">
            <h3 className="font-bold">{t.weekOverview}</h3>
            <p className="mt-1">{summary}</p>
          </div>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200" aria-label={t.family}>
          <h2 className="flex items-center gap-2.5 text-2xl font-bold"><UsersIcon className="h-7 w-7 text-teal-800" />{t.family}</h2>
          <ul className="mt-4 space-y-3">
            {familyMessages.map((m, i) => (
              <li key={i} className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
                {m.kind === "photo" && (
                  <div aria-hidden className="mb-3 flex h-28 items-end rounded-xl bg-gradient-to-br from-teal-300 via-emerald-200 to-amber-200 p-3 font-bold text-teal-950">
                    {t.familyPhoto}
                  </div>
                )}
                <p className="font-bold">{m.author} <span className="text-sm font-semibold text-stone-500">· {m.kind === "photo" ? t.photoKind : t.messageKind}</span></p>
                <p>{m.seedIndex !== undefined ? t.seedMessages[m.seedIndex] : m.text}</p>
              </li>
            ))}
          </ul>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFamilyMessage.trim()) return;
              setFamilyMessages([{ author: ROLE_ACTORS[role], text: newFamilyMessage.trim(), kind: "message" }, ...familyMessages]);
              setNewFamilyMessage("");
            }}
          >
            <label className="sr-only" htmlFor="family-message">{t.familyMessageLabel}</label>
            <input id="family-message" value={newFamilyMessage} onChange={(e) => setNewFamilyMessage(e.target.value)}
              placeholder={t.familyMessagePlaceholder} className="min-h-12 flex-1 rounded-xl border border-stone-300 px-4 py-2" />
            <button className="min-h-12 rounded-xl bg-teal-800 px-5 font-bold text-white hover:bg-teal-700">{t.share}</button>
          </form>
          <h3 className="mt-6 font-bold">{t.whoIsHere}</h3>
          <ul className="mt-2 space-y-2">
            {data.members.map((m) => (
              <li key={m.id} className="flex items-center gap-3">
                <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 font-bold text-teal-900">{m.initials}</span>
                <span><strong>{m.name}</strong> · {m.relation}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200" aria-label={t.familyKnowledge}>
          <h2 className="flex items-center gap-2.5 text-2xl font-bold"><BookIcon className="h-7 w-7 text-teal-800" />{t.familyKnowledge}</h2>
          <p className="mt-1 text-stone-600">{t.familyKnowledgeIntro}</p>
          <form onSubmit={searchContext} className="mt-3 flex gap-2">
            <label className="sr-only" htmlFor="context-search">{t.searchLabel}</label>
            <input id="context-search" value={contextQuery} onChange={(e) => setContextQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="min-h-12 flex-1 rounded-xl border border-stone-300 px-4 py-2" />
            <button className="min-h-12 rounded-xl bg-teal-800 px-5 font-bold text-white hover:bg-teal-700">{t.search}</button>
          </form>
          <ul className="mt-4 space-y-3">
            {contextResults.map(({ note, score }) => (
              <li key={note.title} className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
                <p className="font-bold">{note.title} <span className="text-sm text-teal-800">· {t.matchScore} {score}</span></p>
                <p>{note.body}</p>
                <p className="mt-1 text-sm text-stone-600">{t.source}: {note.source}</p>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 font-bold">{t.recentActivity}</h3>
          <ul className="mt-2 space-y-2 text-stone-700">
            {data.activity.slice(0, 8).map((a) => (
              <li key={a.id}><strong>{a.actor}</strong> {a.text}</li>
            ))}
          </ul>
          <p className="mt-6 rounded-2xl bg-stone-50 p-4 text-sm text-stone-700 ring-1 ring-stone-200">
            <ShieldIcon className="me-1.5 inline h-5 w-5 align-[-3px] text-teal-800" /><strong>{t.privacyTitle}</strong> {t.privacyText}
          </p>
        </section>
      </div>

      <footer className="py-8 text-center text-stone-600">{t.footer}</footer>
    </main>
  );
}
