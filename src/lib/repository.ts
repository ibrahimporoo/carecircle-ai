import { seedState, todayISO } from "./seed-data";
import type { CreateTaskInput } from "./validation";
import type { AuditEntry, FamilyState, Task } from "./types";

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

export function listTasks(): Task[] {
  return [...getState().tasks].sort(
    (a, b) => a.dueDate.localeCompare(b.dueDate) || a.dueTime.localeCompare(b.dueTime),
  );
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
  pushActivity(input.createdBy, `hat die Aufgabe „${task.title}“ für ${task.dueTime} Uhr angelegt.`, "task");
  return task;
}

export function updateTask(taskId: string, patch: Partial<Task>): Task | null {
  const state = getState();
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return null;
  Object.assign(task, patch);
  if (patch.status === "DONE") {
    task.completedAt = new Date().toISOString();
    pushActivity("Familie", `hat „${task.title}“ als erledigt markiert.`, "task");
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

export function pushActivity(actor: string, text: string, kind: "task" | "note" | "agent" | "appointment" | "system") {
  getState().activity.unshift({ id: id("act"), actor, text, at: new Date().toISOString(), kind });
}

export function pushAudit(action: string, actor: string, detail: string, sources: string[]): AuditEntry {
  const entry: AuditEntry = { id: id("audit"), action, actor, detail, at: new Date().toISOString(), sources };
  getState().audit.unshift(entry);
  return entry;
}
