// US phone numbers: 10 digits, with an optional +1 or 1 in front (area code and exchange cannot start with 0 or 1).
// Used when workers register and when the chat assistant picks a number out of a message.
export const PHONE_SEARCH = /(?:\+?1)?[2-9]\d{2}[2-9]\d{6}/;
const PHONE_FULL = new RegExp(`^(?:${PHONE_SEARCH.source})$`);

export const cleanPhone = (s: string) => s.replace(/[\s().-]/g, "");
export const isValidPhone = (s: string) => PHONE_FULL.test(cleanPhone(s));
export const findPhone = (text: string) => cleanPhone(text).match(PHONE_SEARCH)?.[0];
