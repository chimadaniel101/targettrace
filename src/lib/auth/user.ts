import "server-only";
import { db } from "@/lib/db";
import { sessionUserId } from "./session";

// Always re-read the user from the database; never trust anything the browser sends.
export async function getCurrentUser() {
  const id = await sessionUserId();
  if (!id) return null;
  const user = await db.user.findUnique({
    where: { id },
    include: {
      workerProfile: {
        include: { service: true, location: true, qualifications: { orderBy: { createdAt: "desc" } } },
      },
    },
  });
  if (!user || user.suspended) return null;
  return user;
}
