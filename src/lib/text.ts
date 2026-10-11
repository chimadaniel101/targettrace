// Cleaning text that people type into forms (names, bios, messages, notes) before it is stored.
// React already escapes text when it is shown, so this is about a different problem: characters that cannot be seen
// but can disguise text (right-to-left overrides that reverse a name, zero-width characters that make two names look
// the same, control characters that break logs and emails).

// control characters (except tab and new line), the DEL block, zero-width spaces and joiners (not the emoji joiner),
// left-to-right and right-to-left marks and overrides, and the byte-order mark
const HIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​‌‎‏‪-‮⁠-⁤⁦-⁩﻿]/g;

const base = (v: unknown) => String(v ?? "").normalize("NFC").replace(/\r\n?/g, "\n").replace(HIDDEN, "");

// One line: runs of spaces and line breaks become a single space.
export const cleanLine = (v: unknown, max: number) => base(v).replace(/\s+/g, " ").trim().slice(0, max);

// Several lines allowed (bios, messages): tidy blank lines and trailing spaces, keep the paragraphs.
export const cleanMultiline = (v: unknown, max: number) =>
  base(v)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
