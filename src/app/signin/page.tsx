import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCatalog } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/user";
import AuthForms from "@/components/AuthForms";

export const metadata = { title: "Sign in or register — TargetTrace" };

type Params = Promise<{ [key: string]: string | string[] | undefined }>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Content({ searchParams }: { searchParams: Params }) {
  const [sp, user, { services, cities }] = await Promise.all([searchParams, getCurrentUser(), getCatalog()]);
  if (user) redirect("/dashboard");
  return (
    <AuthForms
      services={services.map((s) => ({ slug: s.slug, name: s.name }))}
      cities={cities.map((c) => c.city)}
      initialMode={first(sp.mode) === "register" ? "register" : "signin"}
      initialPlan={first(sp.plan).toLowerCase()}
    />
  );
}

export default function SignInPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <Suspense fallback={<p className="text-center text-muted">Loading…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
