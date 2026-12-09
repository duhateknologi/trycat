export const REF_COOKIE = "tc_ref";
export const REF_DAYS = 30;
// Tanpa 0 O 1 I L agar tidak tertukar saat diketik.
export const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const GIFT_COOKIE = "tc_gift";

export function normalizeCode(value: unknown, length = 8) {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return code.length === length && [...code].every((c) => ALPHABET.includes(c)) ? code : null;
}

export const normalizeGiftCode = (value: unknown) => normalizeCode(value, 12);
