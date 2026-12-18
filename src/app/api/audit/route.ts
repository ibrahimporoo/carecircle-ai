import { NextResponse } from "next/server";
import { getState } from "@/lib/repository";

export async function GET() {
  return NextResponse.json({ audit: getState().audit.slice(0, 20) });
}
