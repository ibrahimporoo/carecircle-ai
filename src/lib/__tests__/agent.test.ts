import { describe, expect, it } from "vitest";
import { answerQuestion, inferPriority, parseRequest, rankNotes, weeklySummary } from "../agent";
import { seedState } from "../seed-data";

const state = seedState();

describe("agent intent parsing", () => {
  it("creates a task from a German reminder with time and assignee", () => {
    const parsed = parseRequest("Erinnere Anna morgen um 9 Uhr an das Rezept von der Apotheke", state);
    expect(parsed.intent).toBe("CREATE_TASK");
    expect(parsed.dueTime).toBe("09:00");
    expect(parsed.assigneeId).toBe("anna");
    expect(parsed.priority).toBe("HIGH");
    expect(parsed.title?.toLowerCase()).toContain("rezept");
  });

  it("parses HH:MM times and pharmacy assignee", () => {
    const parsed = parseRequest("Bitte erstelle eine Aufgabe: Tabletten abholen um 12:30 bei der Apotheke", state);
    expect(parsed.intent).toBe("CREATE_TASK");
    expect(parsed.dueTime).toBe("12:30");
    expect(parsed.assigneeId).toBe("apotheke");
  });

  it("recognises questions and summary requests", () => {
    expect(parseRequest("Wann ist der nächste Arzttermin?", state).intent).toBe("QUESTION");
    expect(parseRequest("Gib mir die Wochenzusammenfassung", state).intent).toBe("WEEKLY_SUMMARY");
  });

  it("escalates emergencies and diagnosis requests instead of answering", () => {
    expect(parseRequest("Margarete ist gefallen und hat starke Schmerzen", state).intent).toBe("ESCALATE");
    expect(parseRequest("Kannst du eine Diagnose stellen, was habe ich?", state).intent).toBe("ESCALATE");
    const answer = answerQuestion("Ich habe Atemnot, was soll ich tun?", state);
    expect(answer.escalated).toBe(true);
    expect(answer.reply).toContain("112");
  });
});

describe("priority inference", () => {
  it("maps German urgency words to priorities", () => {
    expect(inferPriority("dringend erledigen")).toBe("URGENT");
    expect(inferPriority("Tabletten sind wichtig")).toBe("HIGH");
    expect(inferPriority("irgendwann, wenn Zeit ist")).toBe("LOW");
    expect(inferPriority("Spaziergang planen")).toBe("MEDIUM");
  });
});

describe("context ranking and grounded answers", () => {
  it("ranks the medication note first for medication questions", () => {
    const ranked = rankNotes(state.notes, "Welche Medikamente und Tabletten morgens?");
    expect(ranked[0].note.title).toBe("Medikamentenplan");
  });

  it("answers with sources and confidence from family notes", () => {
    const answer = answerQuestion("Welche Medikamente nimmt Margarete morgens?", state);
    expect(answer.reply).toContain("Blutdrucktablette");
    expect(answer.sources[0].title).toBe("Medikamentenplan");
    expect(answer.confidence).toBeGreaterThan(0.5);
  });

  it("admits missing knowledge instead of hallucinating", () => {
    const answer = answerQuestion("Wie ist das Wetter auf dem Mars?", state);
    expect(answer.confidence).toBeLessThan(0.5);
    expect(answer.reply).toContain("nichts Verlässliches");
  });

  it("builds a weekly summary from tasks and appointments", () => {
    const summary = weeklySummary(state);
    expect(summary).toContain("Wochenüberblick");
    expect(summary).toContain("Hausarzt-Kontrolle");
  });
});
