import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/user";
import { isStaffRole } from "@/lib/auth/staff";
import { unreadThreadCount } from "@/lib/messages";

// The sign-in / messages / account links on the right of the header. Reads the visitor's session, so the
// layout wraps it in <Suspense>.
const link = "whitespace-nowrap rounded-lg px-2 py-1.5 text-[14px] font-medium text-muted transition-colors hover:text-fg sm:px-2.5";

export default async function HeaderAccount() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/signin" className={link}>
        Sign in
      </Link>
    );
  }
  const unread = await unreadThreadCount(user);
  return (
    <>
      {isStaffRole(user.role) && (
        <Link href="/staff" className={link}>
          Staff
        </Link>
      )}
      <Link href="/messages" className={`${link} flex items-center gap-1.5`}>
        Messages
        {unread > 0 && (
          <span className="rounded-md bg-brand px-1.5 py-0.5 text-xs font-semibold text-on-brand" aria-label={`${unread} unread`}>
            {unread}
          </span>
        )}
      </Link>
      <Link href="/dashboard" className={link}>
        Account
      </Link>
    </>
  );
}
