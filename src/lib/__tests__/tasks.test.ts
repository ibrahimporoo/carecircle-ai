import { beforeEach, describe, expect, it } from "vitest";
import { createTask, deleteTask, listTasks, resetState, updateTask } from "../repository";
import { createTaskSchema } from "../validation";

describe("task validation", () => {
  it("accepts a valid task and applies defaults", () => {
    const parsed = createTaskSchema.parse({ title: "Einkauf erledigen", assigneeId: "anna", dueTime: "16:00" });
    expect(parsed.priority).toBe("MEDIUM");
    expect(parsed.category).toBe("Alltag");
    expect(parsed.shared).toBe(true);
  });

  it("rejects short titles and invalid times", () => {
    expect(createTaskSchema.safeParse({ title: "ab", assigneeId: "anna", dueTime: "16:00" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ title: "Einkauf", assigneeId: "anna", dueTime: "25:99" }).success).toBe(false);
  });
});

describe("task repository CRUD", () => {
  beforeEach(() => resetState());

  it("creates, completes, shares/unshares and deletes tasks", () => {
    const task = createTask({
      title: "Geburtstagskarte kaufen",
      priority: "HIGH",
      assigneeId: "jonas",
      dueTime: "14:00",
      category: "Familie",
      createdBy: "Anna Weber",
      shared: false,
    });
    expect(listTasks().some((t) => t.id === task.id && !t.shared)).toBe(true);

    const done = updateTask(task.id, { status: "DONE", shared: true });
    expect(done?.status).toBe("DONE");
    expect(done?.shared).toBe(true);
    expect(done?.completedAt).toBeTruthy();

    expect(deleteTask(task.id)).toBe(true);
    expect(listTasks().some((t) => t.id === task.id)).toBe(false);
  });

  it("rejects unknown assignees", () => {
    expect(() =>
      createTask({ title: "Testaufgabe", priority: "LOW", assigneeId: "niemand", dueTime: "10:00", category: "Alltag", createdBy: "Test", shared: true }),
    ).toThrow(/Unbekannte zuständige Person/);
  });
});
