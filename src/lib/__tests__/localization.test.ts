import { beforeEach, describe, expect, it } from "vitest";
import { answerQuestion, weeklySummary } from "../agent";
import { parseLang } from "../i18n";
import { createTask, getDashboard, getState, listNotes, resetState, updateTask } from "../repository";

describe("content localization (de/en/ar)", () => {
  beforeEach(() => resetState());

  it("parses lang values with German fallback", () => {
    expect(parseLang("ar")).toBe("ar");
    expect(parseLang("en")).toBe("en");
    expect(parseLang("de")).toBe("de");
    expect(parseLang("fr")).toBe("de");
    expect(parseLang(null)).toBe("de");
    expect(parseLang(undefined)).toBe("de");
  });

  it("returns localized seed tasks, appointments, members and activity", () => {
    const en = getDashboard("en");
    expect(en.tasks.find((t) => t.id === "t2")?.title).toBe("Walk in the park");
    expect(en.appointments[0].title).toBe("GP check-up");
    expect(en.members.find((m) => m.id === "anna")?.relation).toBe("Daughter");
    expect(en.activity.some((a) => a.text.includes("created today's plan"))).toBe(true);

    const ar = getDashboard("ar");
    expect(ar.tasks.find((t) => t.id === "t2")?.title).toBe("نزهة في الحديقة");
    expect(ar.tasks.find((t) => t.id === "t1")?.description).toContain("ضغط الدم");
    expect(ar.appointments[0].title).toContain("طبيب الأسرة");
    expect(ar.members.find((m) => m.id === "anna")?.relation).toBe("الابنة");
    expect(ar.activity.every((a) => !a.text.includes("Tagesplan"))).toBe(true);

    const de = getDashboard("de");
    expect(de.tasks.find((t) => t.id === "t2")?.title).toBe("Spaziergang im Park");
  });

  it("keeps state across language switches and user text unchanged", () => {
    updateTask("t2", { status: "DONE", shared: false });
    const mine = createTask({
      title: "Call the bank about the card",
      priority: "MEDIUM",
      assigneeId: "anna",
      dueTime: "13:00",
      category: "Alltag",
      createdBy: "Anna Weber",
      shared: true,
    });

    const ar = getDashboard("ar");
    const t2 = ar.tasks.find((t) => t.id === "t2");
    expect(t2?.status).toBe("DONE");
    expect(t2?.shared).toBe(false);
    expect(ar.tasks.find((t) => t.id === mine.id)?.title).toBe("Call the bank about the card");
    // No duplication after switching back and forth.
    expect(getDashboard("en").tasks).toHaveLength(getDashboard("de").tasks.length);
  });

  it("localizes family notes and keeps German tags for ranking", () => {
    const ar = listNotes("ar");
    expect(ar[0].title).toBe("خطة الأدوية");
    expect(ar[0].body).toContain("ضغط الدم");
    expect(ar[0].tags).toContain("medikamente");
    expect(listNotes("en")[0].title).toBe("Medication plan");
  });

  it("localizes the weekly summary", () => {
    const state = getState();
    expect(weeklySummary(state, "en")).toContain("Weekly overview");
    expect(weeklySummary(state, "en")).toContain("GP check-up");
    expect(weeklySummary(state, "ar")).toContain("نظرة على أسبوع");
    expect(weeklySummary(state, "ar")).not.toContain("Wochenüberblick");
    expect(weeklySummary(state)).toContain("Wochenüberblick");
  });

  it("localizes assistant replies while German prompts still work", () => {
    const state = getState();
    const medsAr = answerQuestion("Welche Medikamente nimmt Margarete morgens?", state, "ar");
    expect(medsAr.reply).toContain("ضغط الدم");
    expect(medsAr.sources[0].title).toBe("خطة الأدوية");

    const escEn = answerQuestion("Margarete ist gefallen und hat starke Schmerzen", state, "en");
    expect(escEn.escalated).toBe(true);
    expect(escEn.reply).toContain("112");
    expect(escEn.reply).toContain("human hands");

    const unknownAr = answerQuestion("Wie ist das Wetter auf dem Mars?", state, "ar");
    expect(unknownAr.confidence).toBeLessThan(0.5);
    expect(unknownAr.reply).toContain("لم أجد");

    const summaryEn = answerQuestion("Gib mir die Wochenzusammenfassung", state, "en");
    expect(summaryEn.reply).toContain("Weekly overview");
  });
});
