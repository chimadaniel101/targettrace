import type { Instrumentation } from "next";

// Runs when the server catches an error while handling a request. We email the owner (see src/lib/security-alerts.ts)
// so a broken page or a database problem is noticed in minutes, not when a customer complains.
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  try {
    if (process.env.NEXT_RUNTIME !== "nodejs") return;
    const message = err instanceof Error ? err.message : String(err);
    const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : "";

    // "page not found" and redirects are normal behaviour, not errors
    if (digest.startsWith("NEXT_") || /NEXT_(NOT_FOUND|REDIRECT|HTTP_ERROR)/.test(message)) return;

    const { sendSecurityAlert } = await import("./lib/security-alerts");
    const route = context.routePath || request.path.split("?")[0];
    await Promise.all([
      sendSecurityAlert({
        kind: "server-error",
        key: route,
        everyMs: 15 * 60 * 1000,
        title: `Server error on ${route}`,
        lines: [
          `Page or route: ${request.method} ${route}`,
          `What went wrong: ${message.replace(/\s+/g, " ").slice(0, 300)}`,
          digest ? `Error code: ${digest}` : "",
          "If this keeps happening, check the site's logs in Vercel (Logs tab of the targettrace project).",
        ].filter(Boolean),
      }),
    ]);
  } catch {
    // reporting an error must never cause another one
  }
};
