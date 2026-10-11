import { NextResponse } from "next/server";
import { endSession } from "@/lib/auth/session";
import { sameOrigin } from "@/lib/auth/origin";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await endSession();
  return NextResponse.json({ ok: true });
}
