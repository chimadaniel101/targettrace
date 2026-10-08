import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { hashToken } from "@/lib/emailVerification";
import { ConfirmEmailButton } from "@/components/EmailVerifyActions";

// The link carries a secret token, so don't let the browser pass this URL on to other sites.
export const metadata = {
  title: "Confirm your email — TargetTrace",
  referrer: "no-referrer" as const,
  robots: { index: false, follow: false },
};

type Params = Promise<{ [key: string]: string | string[] | undefined }>;

async function Content({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const token = (Array.isArray(sp.token) ? sp.token[0] : sp.token) ?? "";
  const row = token
    ? await db.emailVerification.findUnique({
        where: { tokenHash: hashToken(token.slice(0, 200)) },
        include: { user: { select: { suspended: true, name: true } } },
      })
    : null;
  const valid = !!row && !row.usedAt && row.expiresAt.getTime() > Date.now() && !row.user.suspended;

  if (!valid) {
    return (
      <div className="space-y-4 rounded-3xl border border-line bg-card p-6">
        <h1 className="text-2xl font-black">This link has expired</h1>
        <p className="text-sm text-muted">
          Confirmation links work once and for 24 hours. If you already confirmed, you&apos;re all set. Otherwise sign in and we&apos;ll show you a button to send a new one.
        </p>
        <Link href="/signin" className="inline-block rounded-xl bg-gradient-to-r from-brand to-brand-deep px-5 py-3 text-sm font-bold text-on-brand">
          Sign in
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-4 rounded-3xl border border-line bg-card p-6">
      <h1 className="text-2xl font-black">Confirm your email</h1>
      <p className="text-sm text-muted">Hi {row!.user.name.split(" ")[0]}, one click and your email address is confirmed.</p>
      <ConfirmEmailButton token={token} />
    </div>
  );
}

export default function VerifyEmail({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-14">
      <Suspense fallback={<p className="text-center text-muted">Checking your link…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
