import { NextResponse } from "next/server";
import { rankNotes } from "@/lib/agent";
import { getState } from "@/lib/repository";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  const state = getState();
  if (!query.trim()) {
    return NextResponse.json({ results: state.notes.map((note) => ({ note, score: 0 })) });
  }
  return NextResponse.json({ results: rankNotes(state.notes, query) });
}
