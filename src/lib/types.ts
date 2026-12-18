export type Lang = "de" | "en" | "ar";
export type Role = "SENIOR" | "RELATIVE" | "PARTNER";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TaskStatus = "OPEN" | "DONE";

export interface Member {
  id: string;
  name: string;
  role: Role;
  relation: string;
  initials: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  assigneeId: string;
  /** Local time "HH:MM" for the demo day plan. */
  dueTime: string;
  /** ISO date (YYYY-MM-DD). */
  dueDate: string;
  category: "Gesundheit" | "Alltag" | "Familie" | "Termin" | "Einkauf" | "Bewegung" | "Technik" | "Haushalt" | "Kultur";
  /** Privacy: only shared items are visible to family/partners. The senior decides. */
  shared: boolean;
  createdBy: string;
  createdAt: string;
  completedAt?: string;
}

export interface Appointment {
  id: string;
  title: string;
  withWhom: string;
  date: string;
  time: string;
  location: string;
  note?: string;
}

export interface FamilyNote {
  id: string;
  title: string;
  body: string;
  tags: string[];
  source: string;
  updatedAt: string;
  /** JSONB-style structured context, mirrored in the Prisma schema. */
  context: Record<string, unknown>;
}

export type ActivityTextKey =
  | "seedPlan"
  | "seedDone"
  | "seedVisit"
  | "taskCreated"
  | "taskDone"
  | "agentTaskCreated"
  | "escalated";

export interface ActivityEntry {
  id: string;
  actor: string;
  text: string;
  /** Structured template so the entry can be rendered in de/en/ar.
   *  `text` remains the canonical German rendering. */
  i18n?: { key: ActivityTextKey; title?: string; time?: string };
  at: string;
  kind: "task" | "note" | "agent" | "appointment" | "system";
}

export interface AuditEntry {
  id: string;
  action: string;
  actor: string;
  detail: string;
  at: string;
  sources: string[];
}

export interface FamilyState {
  seniorName: string;
  members: Member[];
  tasks: Task[];
  appointments: Appointment[];
  notes: FamilyNote[];
  activity: ActivityEntry[];
  audit: AuditEntry[];
}
