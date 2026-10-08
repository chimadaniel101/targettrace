import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "@/lib/db";

// Private folder outside /public, so files are only reachable through an authorised route.
const ROOT = path.join(process.cwd(), "storage", "qualifications");

export const MAX_FILES_PER_UPLOAD = 5;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_FILES_PER_WORKER = 15;

const SIGNATURES: { mime: string; ext: string; test: (b: Buffer) => boolean }[] = [
  { mime: "application/pdf", ext: ".pdf", test: (b) => b.subarray(0, 5).toString("latin1") === "%PDF-" },
  { mime: "image/png", ext: ".png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "image/jpeg", ext: ".jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
];

export type SaveResult = { ok: true } | { ok: false; error: string };

// Checks the real file contents (not the name or declared type) and saves it.
export async function saveQualification(workerId: string, file: File, label: string): Promise<SaveResult> {
  if (file.size === 0) return { ok: false, error: `${file.name} is empty.` };
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: `${file.name} is larger than 5 MB.` };
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = SIGNATURES.find((s) => s.test(buf));
  if (!kind) return { ok: false, error: `${file.name}: only PDF, JPG or PNG files are accepted.` };

  const dir = path.join(ROOT, workerId);
  await mkdir(dir, { recursive: true });
  const storedName = randomBytes(16).toString("hex") + kind.ext;
  await writeFile(path.join(dir, storedName), buf);

  await db.qualification.create({
    data: {
      workerId,
      label: label.slice(0, 80),
      filename: file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120),
      storedName,
      mime: kind.mime,
      size: buf.length,
    },
  });
  return { ok: true };
}

export async function readQualificationFile(workerId: string, storedName: string) {
  if (!/^[a-f0-9]{32}\.(pdf|png|jpg)$/.test(storedName)) return null; // blocks path tricks
  try {
    return await readFile(path.join(ROOT, workerId, storedName));
  } catch {
    return null;
  }
}
