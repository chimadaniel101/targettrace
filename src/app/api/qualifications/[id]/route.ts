import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/user";
import { readQualificationFile } from "@/lib/uploads";

// Only the worker who uploaded a file, or TargetTrace staff, can open it.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Not found", { status: 404 });

  const q = await db.qualification.findUnique({ where: { id }, include: { worker: true } });
  const isOwner = q?.worker.userId === user.id;
  const isStaff = user.role === "OPERATOR" || user.role === "ADMIN";
  if (!q || (!isOwner && !isStaff)) return new NextResponse("Not found", { status: 404 });

  const data = await readQualificationFile(q.workerId, q.storedName);
  if (!data) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": q.mime,
      "Content-Disposition": `inline; filename="${q.filename.replace(/"/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
