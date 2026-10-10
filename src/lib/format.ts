const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });
export const when = (d: Date | string) => fmt.format(new Date(d));
export const naira = (n: number | null | undefined) => (n == null ? "Not set" : `₦${n.toLocaleString("en-NG")}`);
