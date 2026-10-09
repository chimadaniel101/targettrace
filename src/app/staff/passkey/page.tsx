import { notFound, redirect } from "next/navigation";
import { assertStaff } from "@/lib/auth/staff";
import { hasPasskey, passkeyConfigured } from "@/lib/auth/passkey";
import PasskeyForm from "@/components/PasskeyForm";

export const instant = false;

export default async function PasskeyPage() {
  const staff = await assertStaff();
  if (staff.role !== "ADMIN") notFound();
  if (await hasPasskey(staff.id)) redirect("/staff/reports");

  return (
    <div className="mx-auto max-w-sm py-8">
      <p className="eyebrow">Admin</p>
      <h1 className="mt-2 text-2xl">Enter your passkey</h1>
      <p className="mt-2 text-sm text-muted">The reports show registrations and money, so they have an extra lock on top of your sign-in.</p>
      {passkeyConfigured() ? (
        <PasskeyForm />
      ) : (
        <p className="mt-6 rounded-lg border border-line bg-section px-4 py-3 text-sm text-muted">
          No passkey is set up on the server yet, so the reports stay locked. Add <code className="font-mono">ADMIN_PASSKEY</code> (at least 8 characters) to the environment settings, then redeploy.
        </p>
      )}
    </div>
  );
}
