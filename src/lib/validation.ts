import { z } from "zod";

export const prioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
export const categorySchema = z.enum(["Gesundheit", "Alltag", "Familie", "Termin", "Einkauf", "Bewegung", "Technik", "Haushalt", "Kultur"]);

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, "Bitte einen Titel mit mindestens 3 Zeichen angeben.").max(120),
  description: z.string().trim().max(500).optional(),
  priority: prioritySchema.default("MEDIUM"),
  assigneeId: z.string().min(1),
  dueTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Bitte eine Uhrzeit im Format HH:MM angeben."),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  category: categorySchema.default("Alltag"),
  createdBy: z.string().trim().min(1).max(80).default("Familie"),
  shared: z.boolean().default(true),
});

export const updateTaskSchema = z.object({
  status: z.enum(["OPEN", "DONE"]).optional(),
  priority: prioritySchema.optional(),
  assigneeId: z.string().min(1).optional(),
  dueTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  title: z.string().trim().min(3).max(120).optional(),
  shared: z.boolean().optional(),
});

export const assistantRequestSchema = z.object({
  message: z.string().trim().min(2).max(1000),
  role: z.enum(["SENIOR", "RELATIVE", "PARTNER"]).default("RELATIVE"),
  actorName: z.string().trim().min(1).max(80).default("Familie"),
  lang: z.enum(["de", "en", "ar"]).default("de"),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
