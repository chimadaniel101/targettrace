// Phone numbers: US (10 digits, optional +1 or 1 in front) and Nigerian numbers are both accepted.
// Used when workers register and when the chat assistant picks a number out of a message.
export const PHONE_SEARCH = /(?:\+?234|0)[789][01]\d{8}|(?:\+?1)?[2-9]\d{2}[2-9]\d{6}/;
const PHONE_FULL = new RegExp(`^(?:${PHONE_SEARCH.source})$`);

export const cleanPhone = (s: string) => s.replace(/[\s().-]/g, "");
export const isValidPhone = (s: string) => PHONE_FULL.test(cleanPhone(s));
export const findPhone = (text: string) => cleanPhone(text).match(PHONE_SEARCH)?.[0];
