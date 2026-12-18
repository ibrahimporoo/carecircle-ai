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

describe("english and arabic intent parsing", () => {
  it("creates a task from an English reminder with time and assignee", () => {
    const parsed = parseRequest("Remind Anna tomorrow at 9 about the pharmacy prescription", state);
    expect(parsed.intent).toBe("CREATE_TASK");
    expect(parsed.dueTime).toBe("09:00");
    expect(parsed.assigneeId).toBe("anna");
    expect(parsed.priority).toBe("HIGH");
  });

  it("parses pm times in English", () => {
    const parsed = parseRequest("Please create a task: pick up tablets at 3 pm", state);
    expect(parsed.intent).toBe("CREATE_TASK");
    expect(parsed.dueTime).toBe("15:00");
  });

  it("creates a task from an Arabic reminder with Arabic-Indic digits", () => {
    const parsed = parseRequest("ذكّرني غدًا في الساعة ٩ بوصفة الصيدلية", state);
    expect(parsed.intent).toBe("CREATE_TASK");
    expect(parsed.dueTime).toBe("09:00");
    expect(parsed.priority).toBe("HIGH");
  });

  it("parses Arabic evening times", () => {
    const parsed = parseRequest("ذكّرني اليوم في الساعة ٦ مساءً بالاتصال بآنا", state);
    expect(parsed.intent).toBe("CREATE_TASK");
    expect(parsed.dueTime).toBe("18:00");
  });

  it("recognises English and Arabic questions and summaries", () => {
    expect(parseRequest("When is the next doctor appointment?", state).intent).toBe("QUESTION");
    expect(parseRequest("Give me the weekly summary", state).intent).toBe("WEEKLY_SUMMARY");
    expect(parseRequest("متى الموعد التالي عند الطبيب؟", state).intent).toBe("QUESTION");
    expect(parseRequest("أعطني ملخص الأسبوع", state).intent).toBe("WEEKLY_SUMMARY");
  });

  it("escalates English and Arabic emergencies and diagnosis requests", () => {
    expect(parseRequest("Margarete has fallen and has severe pain", state).intent).toBe("ESCALATE");
    expect(parseRequest("Can you diagnose what I have?", state).intent).toBe("ESCALATE");
    expect(parseRequest("سقطت الجدة ولديها ألم شديد", state).intent).toBe("ESCALATE");
    expect(parseRequest("هل يمكنك تقديم تشخيص لحالتي؟", state).intent).toBe("ESCALATE");
    const answer = answerQuestion("سقطت الجدة ولديها ألم شديد", state, "ar");
    expect(answer.escalated).toBe(true);
    expect(answer.reply).toContain("112");
  });

  it("maps English and Arabic urgency words to priorities", () => {
    expect(inferPriority("urgent, do it immediately")).toBe("URGENT");
    expect(inferPriority("the medication is important")).toBe("HIGH");
    expect(inferPriority("هذا عاجل")).toBe("URGENT");
    expect(inferPriority("الدواء مهم")).toBe("HIGH");
  });
});
