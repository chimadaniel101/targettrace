// The marketplace serves California: US dollars and Pacific time.
export const TIME_ZONE = "America/Los_Angeles";
const fmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: TIME_ZONE });
export const when = (d: Date | string) => fmt.format(new Date(d));
export const usd = (n: number | null | undefined) => (n == null ? "Not set" : `$${n.toLocaleString("en-US")}`);
