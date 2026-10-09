import "server-only";
import { db } from "@/lib/db";

// Documents are stored inside the database (table QualificationFile), never as public files and never on
// the server's disk (online hosting wipes disk). They can only be opened through an authorised route.

export const MAX_FILES_PER_UPLOAD = 5;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_FILES_PER_WORKER = 15;

const SIGNATURES: { mime: string; test: (b: Buffer) => boolean }[] = [
  { mime: "application/pdf", test: (b) => b.subarray(0, 5).toString("latin1") === "%PDF-" },
  { mime: "image/png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
];

export type SaveResult = { ok: true } | { ok: false; error: string };

// Checks the real file contents (not the name or declared type) and saves it.
export async function saveQualification(workerId: string, file: File, label: string): Promise<SaveResult> {
  if (file.size === 0) return { ok: false, error: `${file.name} is empty.` };
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: `${file.name} is larger than 5 MB.` };
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = SIGNATURES.find((s) => s.test(buf));
  if (!kind) return { ok: false, error: `${file.name}: only PDF, JPG or PNG files are accepted.` };

  await db.qualification.create({
    data: {
      workerId,
      label: label.slice(0, 80),
      filename: file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120),
      mime: kind.mime,
      size: buf.length,
      file: { create: { data: buf } },
    },
  });
  return { ok: true };
}

// The bytes for one document. The caller must already have checked who is allowed to see it.
export async function readQualificationFile(qualificationId: string): Promise<Buffer | null> {
  const row = await db.qualificationFile.findUnique({ where: { id: qualificationId } });
  return row ? Buffer.from(row.data) : null;
}
