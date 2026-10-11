import { NextResponse, after } from "next/server";
import { sendVerificationEmail } from "@/lib/emailVerification";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { allow, clientIp } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { passwordProblem } from "@/lib/auth/password-policy";
import { saveQualification, MAX_FILES_PER_UPLOAD } from "@/lib/uploads";
import { cleanPhone, isValidPhone } from "@/lib/phone";
import { cleanPlace, DEFAULT_COUNTRY, OTHER_PLACE } from "@/lib/locations";
import { cleanLine, cleanMultiline } from "@/lib/text";
import { tooBig } from "@/lib/http";

const PLANS = ["FREE", "PROFESSIONAL", "BUSINESS"];
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const str = (f: FormData, k: string, max = 200) => cleanLine(f.get(k), max);
const MAX_BODY_BYTES = 27 * 1024 * 1024; // 5 files of 5 MB plus the form fields

export async function POST(req: Request) {
  // Each sign-up sends an email and can store files, so one visitor can't create accounts without limit.
  if (!sameOrigin(req)) return fail("Forbidden", 403);
  if (!(await allow(`register-ip:${clientIp(req)}`, 6, 60 * 60 * 1000))) return fail("Too many sign-ups from your connection. Please try again later.", 429);

  if (tooBig(req, MAX_BODY_BYTES)) return fail("That upload is too large.", 413);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("Could not read the form.");
  }

  const name = str(form, "name", 100);
  const email = str(form, "email", 200).toLowerCase();
  const phone = cleanPhone(str(form, "phone", 30));
  const password = String(form.get("password") ?? "");
  const plan = str(form, "plan", 20).toUpperCase();
  const serviceSlug = str(form, "service", 60);
  const cityChoice = str(form, "city", 60);
  const cityOther = str(form, "cityOther", 80);
  const yearsExp = Math.min(60, Math.max(0, parseInt(str(form, "yearsExp", 3), 10) || 0));
  const bio = cleanMultiline(form.get("bio"), 1000);
  const priceRaw = parseInt(str(form, "priceFrom", 12).replace(/[^\d]/g, ""), 10);
  const priceFrom = Number.isFinite(priceRaw) && priceRaw > 0 ? priceRaw : null;
  const businessName = str(form, "businessName", 120);
  const rcNumber = str(form, "rcNumber", 40);
  const labels = form.getAll("label").map((l) => cleanLine(l, 80));
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);

  if (name.length < 2) return fail("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("Please enter a valid email address.");
  if (!isValidPhone(phone)) return fail("Please enter a valid phone number, e.g. (415) 555-0132.");
  const weak = passwordProblem(password, { email, name });
  if (weak) return fail(weak);
  if (!PLANS.includes(plan)) return fail("Please choose a plan.");
  if (plan === "BUSINESS" && businessName.length < 2) return fail("Please enter your business name.");
  if (files.length > MAX_FILES_PER_UPLOAD) return fail(`You can upload up to ${MAX_FILES_PER_UPLOAD} files at once.`);

  // The town is either one from the list, or "Other" with a name the worker typed.
  let placeName = cityChoice;
  if (cityChoice === OTHER_PLACE) {
    const cleaned = cleanPlace(cityOther);
    if (!cleaned) return fail("Please type the town or city you work in (letters only, up to 60 characters).");
    placeName = cleaned;
  }

  const [service, listed, taken] = await Promise.all([
    db.service.findUnique({ where: { slug: serviceSlug } }),
    placeName ? db.location.findFirst({ where: { city: { equals: placeName, mode: "insensitive" } } }) : null,
    db.user.findUnique({ where: { email } }),
  ]);
  if (!service) return fail("Please choose your trade.");
  if (!placeName) return fail("Please choose your city.");
  if (cityChoice !== OTHER_PLACE && !listed) return fail("Please choose your city.");
  if (taken) return fail("An account with this email already exists. Try signing in instead.", 409);

  // a typed town that is not in the database yet becomes a "custom" location (kept out of the pick lists)
  const location =
    listed ??
    (await db.location.upsert({
      where: { country_city: { country: DEFAULT_COUNTRY, city: placeName } },
      update: {},
      create: { country: DEFAULT_COUNTRY, city: placeName, custom: true },
    }));

  const user = await db.user.create({
    data: {
      name,
      email,
      phone,
      role: "WORKER",
      passwordHash: await hashPassword(password),
      workerProfile: {
        create: {
          serviceId: service.id,
          locationId: location.id,
          plan,
          yearsExp,
          bio,
          priceFrom,
          businessName: plan === "BUSINESS" ? businessName : businessName || null,
          rcNumber: plan === "BUSINESS" ? rcNumber || null : null,
          verification: "UNVERIFIED",
        },
      },
    },
    include: { workerProfile: true },
  });

  // Save qualifications. Problem files are reported but never block the account.
  const problems: string[] = [];
  let saved = 0;
  for (const [i, file] of files.entries()) {
    const r = await saveQualification(user.workerProfile!.id, file, labels[i] ?? "");
    if (r.ok) saved++;
    else problems.push(r.error);
  }
  if (saved > 0) {
    await db.workerProfile.update({ where: { id: user.workerProfile!.id }, data: { verification: "PENDING" } });
  }

  after(() => sendVerificationEmail(user)); // confirmation link goes out after the reply, so sign-up stays fast
  await startSession(user.id);
  return NextResponse.json({ ok: true, saved, problems });
}
