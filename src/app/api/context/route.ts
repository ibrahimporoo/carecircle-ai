import { NextResponse } from "next/server";
import { rankNotes } from "@/lib/agent";
import { parseLang } from "@/lib/i18n";
import { getState, listNotes } from "@/lib/repository";
import { localizeNote } from "@/lib/seed-data";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("q") ?? "";
  const lang = parseLang(params.get("lang"));
  const state = getState();
  if (!query.trim()) {
    return NextResponse.json({ results: listNotes(lang).map((note) => ({ note, score: 0 })) });
  }
  // Rank against German + localized text so queries in any of the three
  // languages match; return the localized copies for display.
  const merged = state.notes.map((note) => {
    const localized = localizeNote(note, lang);
    return {
      ...note,
      title: `${note.title} ${localized.title}`,
      body: `${note.body} ${localized.body}`,
      tags: [...note.tags, ...localized.tags],
    };
  });
  const results = rankNotes(merged, query).map(({ note, score }) => ({
    note: localizeNote(state.notes.find((n) => n.id === note.id) ?? note, lang),
    score,
  }));
  return NextResponse.json({ results });
}
