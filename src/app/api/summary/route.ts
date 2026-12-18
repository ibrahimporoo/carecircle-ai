import { NextResponse } from "next/server";
import { weeklySummary } from "@/lib/agent";
import { getState, pushAudit } from "@/lib/repository";
import { parseLang } from "@/lib/i18n";

export async function GET(request: Request) {
  const lang = parseLang(new URL(request.url).searchParams.get("lang"));
  const state = getState();
  const summary = weeklySummary(state, lang);
  pushAudit("agent.weekly_summary", "Familie", summary.slice(0, 160), ["Aufgaben & Termine"]);
  return NextResponse.json({
    summary,
    stats: {
      done: state.tasks.filter((t) => t.status === "DONE").length,
      open: state.tasks.filter((t) => t.status === "OPEN").length,
      importantOpen: state.tasks.filter((t) => t.status === "OPEN" && (t.priority === "HIGH" || t.priority === "URGENT")).length,
      appointments: state.appointments.length,
    },
  });
}
