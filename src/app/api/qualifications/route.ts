import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/user";
import { saveQualification, MAX_FILES_PER_UPLOAD, MAX_FILES_PER_WORKER } from "@/lib/uploads";

// Upload more qualifications from the worker's own account page.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  const profile = user?.workerProfile;
  if (!user || !profile) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Could not read the upload." }, { status: 400 });
  }
  const labels = form.getAll("label").map((l) => String(l).trim());
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return NextResponse.json({ error: "Choose at least one file." }, { status: 400 });
  if (files.length > MAX_FILES_PER_UPLOAD) {
    return NextResponse.json({ error: `You can upload up to ${MAX_FILES_PER_UPLOAD} files at once.` }, { status: 400 });
  }
  const existing = await db.qualification.count({ where: { workerId: profile.id } });
  if (existing + files.length > MAX_FILES_PER_WORKER) {
    return NextResponse.json({ error: `You can keep up to ${MAX_FILES_PER_WORKER} files in total.` }, { status: 400 });
  }

  const problems: string[] = [];
  let saved = 0;
  for (const [i, file] of files.entries()) {
    const r = await saveQualification(profile.id, file, labels[i] ?? "");
    if (r.ok) saved++;
    else problems.push(r.error);
  }
  if (saved > 0 && profile.verification === "UNVERIFIED") {
    await db.workerProfile.update({ where: { id: profile.id }, data: { verification: "PENDING" } });
  }
  return NextResponse.json({ ok: true, saved, problems });
}
