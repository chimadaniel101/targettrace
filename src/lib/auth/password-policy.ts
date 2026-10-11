import "server-only";

// Rules for choosing a password. Returns a message to show the person, or null when the password is fine.
// The most common passwords are what attackers try first, so those are refused even when they are long enough.
const COMMON = new Set([
  "password", "password1", "password12", "password123", "passw0rd", "p@ssw0rd", "12345678", "123456789", "1234567890",
  "11111111", "00000000", "87654321", "qwertyui", "qwerty123", "qwertyuiop", "1q2w3e4r", "1qaz2wsx", "iloveyou",
  "admin123", "administrator", "welcome1", "welcome123", "letmein1", "letmein123", "abc12345", "abcd1234", "monkey123",
  "dragon123", "football1", "baseball1", "superman1", "trustno1", "changeme", "changeme1", "targettrace", "targettrace1",
  "targettrace123", "california", "california1", "california123",
]);

export function passwordProblem(password: string, who: { email?: string; name?: string } = {}): string | null {
  if (password.length < 8) return "Your password must be at least 8 characters.";
  if (password.length > 200) return "That password is too long.";
  const lower = password.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(password)) return "That password is too easy to guess. Please choose a different one.";
  const local = (who.email ?? "").split("@")[0].toLowerCase();
  if (local.length >= 4 && lower.includes(local)) return "Your password should not contain your email address.";
  const first = (who.name ?? "").split(/\s+/)[0]?.toLowerCase() ?? "";
  if (first.length >= 4 && lower === first) return "Your password should not be just your name.";
  return null;
}
