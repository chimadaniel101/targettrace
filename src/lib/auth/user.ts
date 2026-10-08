import "server-only";
import { db } from "@/lib/db";
import { readSession } from "./session";

// Always re-read the user from the database; never trust anything the browser sends.
export async function getCurrentUser() {
  const session = await readSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    include: {
      workerProfile: {
        include: { service: true, location: true, qualifications: { orderBy: { createdAt: "desc" } } },
      },
    },
  });
  if (!user || user.suspended) return null;
  // A password change signs out every login that was issued before it.
  if (user.passwordChangedAt && session.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) return null;
  return user;
}
