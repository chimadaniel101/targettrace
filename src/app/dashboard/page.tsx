import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/user";
import { planById, priceLabel } from "@/lib/plans";
import { LogoutButton, UploadForm } from "@/components/DashboardActions";
import { ResendEmailButton } from "@/components/EmailVerifyActions";

export const metadata = { title: "My account | TargetTrace" };

type Params = Promise<{ [key: string]: string | string[] | undefined }>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const STATUS: Record<string, { label: string; tone: string; text: string }> = {
  UNVERIFIED: {
    label: "Not verified yet",
    tone: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    text: "Upload your qualifications below. Customers can't find you in search until the TargetTrace team has verified you.",
  },
  PENDING: {
    label: "Under review",
    tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    text: "Thanks! We're reviewing your documents. You'll appear in search as soon as you're approved. You can still add more files.",
  },
  VERIFIED: {
    label: "Verified",
    tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    text: "You're verified. Customers in your city can find you.",
  },
};

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

async function Content({ searchParams }: { searchParams: Params }) {
  const [user, sp] = await Promise.all([getCurrentUser(), searchParams]);
  if (!user) redirect("/signin");
  const w = user.workerProfile;

  if (!w) {
    const staff = user.role === "ADMIN" || user.role === "OPERATOR";
    return (
      <div className="space-y-6">
        {!user.emailVerifiedAt && user.role === "CUSTOMER" && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm">
            <strong>Please confirm your email address.</strong> We sent a link to <span className="font-semibold">{user.email}</span>.
            Until it is confirmed, we cannot email you when a worker replies.
            <ResendEmailButton />
          </div>
        )}
        <div className="rounded-xl border border-line bg-card p-8">
          <h1 className="text-2xl font-semibold">Hi {user.name.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-muted">{user.email}</p>
          <p className="mt-4 text-muted">
            {user.role === "CUSTOMER"
              ? "Find a verified worker and message them here."
              : staff
                ? "This is a TargetTrace team account."
                : "This account has no worker profile."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {user.role === "CUSTOMER" && (
              <>
                <Link href="/find" className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-deep">Find a worker</Link>
                <Link href="/messages" className="rounded-lg border border-line-hi px-5 py-2.5 text-sm font-semibold hover:bg-card-hi">My messages</Link>
              </>
            )}
            {staff && (
              <Link href="/staff" className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-deep">Open the staff area</Link>
            )}
            <LogoutButton />
          </div>
        </div>
      </div>
    );
  }

  const plan = planById(w.plan);
  const status = STATUS[w.verification] ?? STATUS.UNVERIFIED;

  return (
    <div className="space-y-6">
      {first(sp.welcome) && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-4 text-sm">
          <strong>Welcome to TargetTrace, {user.name.split(" ")[0]}!</strong> Your account is ready.
        </div>
      )}
      {!user.emailVerifiedAt && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm">
          <strong>Please confirm your email address.</strong> We sent a link to <span className="font-semibold">{user.email}</span>.
          You can&apos;t be approved until it&apos;s confirmed.
          <ResendEmailButton />
        </div>
      )}
      {first(sp.upload) === "problems" && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-sm">
          Your account was created, but some files couldn&apos;t be uploaded (PDF, JPG or PNG up to 5 MB only). Please add them below.
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{w.businessName || user.name}</h1>
          <p className="mt-1 text-muted">{w.service.name} · {w.location.city} · {w.yearsExp} yrs experience</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/messages" className="rounded-xl border border-line-hi px-4 py-2 text-sm font-semibold hover:bg-card-hi">Messages</Link>
          <LogoutButton />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-card p-6">
          <div className="text-sm font-semibold text-faint">Verification</div>
          <span className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-bold ${status.tone}`}>{status.label}</span>
          <p className="mt-3 text-sm text-muted">{status.text}</p>
          {w.verificationNote && w.verification !== "VERIFIED" && (
            <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
              <div className="text-xs font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">Message from the TargetTrace team</div>
              <p className="mt-1">{w.verificationNote}</p>
            </div>
          )}
        </div>
        <div className="rounded-xl border border-line bg-card p-6">
          <div className="text-sm font-semibold text-faint">Your plan</div>
          <div className="mt-2 text-xl font-semibold">{plan.name}</div>
          <p className="text-sm text-muted">{plan.tagline}</p>
          <p className="mt-2 text-xs text-faint">{priceLabel(plan)}</p>
        </div>
      </div>

      <section className="rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold">Your qualifications</h2>
        <p className="mt-1 text-sm text-muted">Only you and the TargetTrace team can open these files.</p>

        {w.qualifications.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line-hi p-4 text-sm text-muted">Nothing uploaded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
            {w.qualifications.map((q) => (
              <li key={q.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{q.label || q.filename}</div>
                  <div className="truncate text-xs text-faint">{q.filename} · {kb(q.size)}</div>
                </div>
                <a href={`/api/qualifications/${q.id}`} target="_blank" rel="noreferrer" className="shrink-0 font-semibold text-brand-text hover:underline">
                  View
                </a>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 border-t border-line pt-5">
          <h3 className="mb-3 text-sm font-bold">Add a document</h3>
          <UploadForm />
        </div>
      </section>
    </div>
  );
}

export default function Dashboard({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
      <Suspense fallback={<p className="text-muted">Loading your account…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
