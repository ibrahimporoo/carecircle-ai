import { localizeActivity, localizeAppointment, localizeMember, localizeNote, localizeTask, seedState, todayISO } from "./seed-data";
import type { CreateTaskInput } from "./validation";
import type { ActivityEntry, AuditEntry, FamilyNote, FamilyState, Lang, Task } from "./types";

/**
 * Repository layer.
 *
 * Demo mode (default): seeded in-memory state, so the app runs anywhere
 * without external services. Production mode: the same interface maps 1:1
 * to the Prisma models in prisma/schema.prisma (PostgreSQL + JSONB +
 * pgvector). Swap `getState()` for Prisma queries behind this interface;
 * API routes and the agent never touch storage directly.
 */
const globalStore = globalThis as unknown as { __carecircle?: FamilyState };

export function getState(): FamilyState {
  if (!globalStore.__carecircle) globalStore.__carecircle = seedState();
  return globalStore.__carecircle;
}

/** Test helper: reset to a fresh seed. */
export function resetState(): FamilyState {
  globalStore.__carecircle = seedState();
  return globalStore.__carecircle;
}

function id(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function listTasks(lang: Lang = "de"): Task[] {
  return [...getState().tasks]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.dueTime.localeCompare(b.dueTime))
    .map((task) => localizeTask(task, lang));
}

/**
 * Localized dashboard view. The stored state stays canonical German;
 * only the returned copies are translated, so status/sharing and
 * user-created content persist across language switches.
 */
export function getDashboard(lang: Lang = "de") {
  const state = getState();
  return {
    seniorName: state.seniorName,
    members: state.members.map((m) => localizeMember(m, lang)),
    tasks: listTasks(lang),
    appointments: state.appointments.map((a) => localizeAppointment(a, lang)),
    activity: state.activity.slice(0, 12).map((a) => localizeActivity(a, lang)),
  };
}

export function listNotes(lang: Lang = "de"): FamilyNote[] {
  return getState().notes.map((note) => localizeNote(note, lang));
}

export function createTask(input: CreateTaskInput): Task {
  const state = getState();
  if (!state.members.some((m) => m.id === input.assigneeId)) {
    throw new Error(`Unbekannte zuständige Person: ${input.assigneeId}`);
  }
  const task: Task = {
    id: id("task"),
    title: input.title,
    description: input.description,
    status: "OPEN",
    priority: input.priority,
    assigneeId: input.assigneeId,
    dueTime: input.dueTime,
    dueDate: input.dueDate ?? todayISO(),
    category: input.category,
    createdBy: input.createdBy,
    shared: input.shared,
    createdAt: new Date().toISOString(),
  };
  state.tasks.push(task);
  pushActivity(input.createdBy, `hat die Aufgabe „${task.title}“ für ${task.dueTime} Uhr angelegt.`, "task", { key: "taskCreated", title: task.title, time: task.dueTime });
  return task;
}

export function updateTask(taskId: string, patch: Partial<Task>): Task | null {
  const state = getState();
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return null;
  Object.assign(task, patch);
  if (patch.status === "DONE") {
    task.completedAt = new Date().toISOString();
    pushActivity("Familie", `hat „${task.title}“ als erledigt markiert.`, "task", { key: "taskDone", title: task.title });
  }
  if (patch.status === "OPEN") task.completedAt = undefined;
  return task;
}

export function deleteTask(taskId: string): boolean {
  const state = getState();
  const before = state.tasks.length;
  state.tasks = state.tasks.filter((t) => t.id !== taskId);
  return state.tasks.length < before;
}

export function pushActivity(
  actor: string,
  text: string,
  kind: "task" | "note" | "agent" | "appointment" | "system",
  i18n?: ActivityEntry["i18n"],
) {
  getState().activity.unshift({ id: id("act"), actor, text, i18n, at: new Date().toISOString(), kind });
}

export function pushAudit(action: string, actor: string, detail: string, sources: string[]): AuditEntry {
  const entry: AuditEntry = { id: id("audit"), action, actor, detail, at: new Date().toISOString(), sources };
  getState().audit.unshift(entry);
  return entry;
}
