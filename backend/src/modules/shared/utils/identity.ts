import { sha256Text } from "./hash.js";

const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_REGEX = /(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)(?:9\s?)?\d{4}[-\s]?\d{4}/;

export function extractEmail(text: string): string | null {
  const match = text.match(EMAIL_REGEX);
  return match?.[0]?.toLowerCase() ?? null;
}

export function extractPhone(text: string): string | null {
  const match = text.match(PHONE_REGEX);
  return match?.[0]?.replace(/\s+/g, " ").trim() ?? null;
}

export function buildIdentityKey(email?: string | null, phone?: string | null): string | null {
  const normalizedEmail = email?.trim().toLowerCase() ?? "";
  const normalizedPhone = phone?.replace(/\D/g, "") ?? "";

  if (normalizedEmail) {
    return `email:${sha256Text(normalizedEmail)}`;
  }

  if (normalizedPhone.length >= 10) {
    return `phone:${sha256Text(normalizedPhone)}`;
  }

  return null;
}

export function looksLikeDuplicateIdentity(a: { email?: string | null; phone?: string | null }, b: { email?: string | null; phone?: string | null }) {
  const keyA = buildIdentityKey(a.email, a.phone);
  const keyB = buildIdentityKey(b.email, b.phone);
  return Boolean(keyA && keyB && keyA === keyB);
}
