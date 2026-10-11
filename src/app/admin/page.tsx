import { redirect } from "next/navigation";
import { hasPasskey, passkeyConfigured } from "@/lib/auth/passkey";
import PasskeyForm from "@/components/PasskeyForm";

export const instant = false;

export default async function AdminGate() {
  if (await hasPasskey()) redirect("/admin/reports");

  return (
    <div className="mx-auto max-w-sm py-10">
      <p className="eyebrow">Admin</p>
      <h1 className="mt-2 text-2xl">Enter your passkey</h1>
      <p className="mt-2 text-sm text-muted">Reports, worker review and chats are behind this passkey. You do not need to sign in.</p>
      {passkeyConfigured() ? (
        <PasskeyForm />
      ) : (
        <p className="mt-6 rounded-lg border border-line bg-section px-4 py-3 text-sm text-muted">
          No passkey is set up on the server yet, so this area stays locked. Add <code className="font-mono">ADMIN_PASSKEY</code> (at least 12 characters) to the environment settings, then redeploy.
        </p>
      )}
    </div>
  );
}
