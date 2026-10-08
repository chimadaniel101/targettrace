import { ForgotForm } from "@/components/PasswordForms";

export const metadata = { title: "Forgot password — TargetTrace" };

export default function ForgotPassword() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-14">
      <ForgotForm />
    </main>
  );
}
