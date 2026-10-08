import { Suspense } from "react";
import Link from "next/link";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { ResetForm } from "@/components/PasswordForms";

// The link carries a secret token, so don't let the browser pass this URL on to other sites.
export const metadata = {
  title: "Choose a new password — BuildLink",
  referrer: "no-referrer" as const,
  robots: { index: false, follow: false },
};

type Params = Promise<{ [key: string]: string | string[] | undefined }>;

async function Content({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const token = (Array.isArray(sp.token) ? sp.token[0] : sp.token) ?? "";
  const reset = token
    ? await db.passwordReset.findUnique({
        where: { tokenHash: createHash("sha256").update(token.slice(0, 200)).digest("hex") },
        include: { user: { select: { suspended: true } } },
      })
    : null;
  const valid = !!reset && !reset.usedAt && reset.expiresAt.getTime() > Date.now() && !reset.user.suspended;

  if (!valid) {
    return (
      <div className="space-y-4 rounded-3xl border border-line bg-card p-6">
        <h1 className="text-2xl font-black">This link has expired</h1>
        <p className="text-sm text-muted">Reset links work once and only for 60 minutes. You can ask for a new one.</p>
        <Link href="/forgot-password" className="inline-block rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white">
          Send me a new link
        </Link>
      </div>
    );
  }
  return <ResetForm token={token} />;
}

export default function ResetPassword({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-14">
      <Suspense fallback={<p className="text-center text-muted">Checking your link…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
