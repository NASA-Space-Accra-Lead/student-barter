/**
 * Contact-sharing guard for chat messages and swap-proposal notes.
 *
 * Barter Hall swaps are arranged and settled in person, but the
 * conversation itself is meant to stay in the app. This module detects
 * phone numbers, external links, e-mail addresses and social handles in
 * free text so the server can reject them before they are stored or
 * delivered. It is pure and client-safe: the same checks power the live
 * warning in the message composer and the authoritative server check in
 * `sendMessage` / `createOffer` (src/lib/store.ts).
 *
 * Detection notes:
 *  - Text is NFKC-normalized first (full-width digits like `０２４` become
 *    ASCII) and zero-width characters are stripped, closing the obvious
 *    obfuscation tricks.
 *  - Ghanaian phone formats: `0244123456`, `+233244123456`,
 *    `233244123456`, with spaces/dashes/dots/parentheses between digits.
 *    A 9–10 digit sequence is required, so ordinary numbers (quantities,
 *    room numbers, prices, times) are not flagged.
 *  - Spelled-out digit runs of 7+ number words ("zero two four…") count
 *    as a phone attempt.
 *  - This is friction, not a guarantee: splitting a number across
 *    messages or substituting letters for digits can still evade it.
 *    The goal is to make casual off-app contact sharing impossible and
 *    to set the norm at the moment of typing.
 */

export type ContactHitKind =
  | "phone"
  | "spelled-phone"
  | "link"
  | "email"
  | "handle";

export type ContactHit = { kind: ContactHitKind };

export const CONTACT_BLOCK_MESSAGE =
  "That looks like a phone number or an external link. For your safety, keep the conversation — and the swap — inside Barter Hall.";

/** Thrown by the store layer; API routes turn it into that friendly 400. */
export class ContactSharingBlockedError extends Error {
  readonly hit: ContactHit;
  constructor(hit: ContactHit) {
    super(CONTACT_BLOCK_MESSAGE);
    this.name = "ContactSharingBlockedError";
    this.hit = hit;
  }
}

/* -------------------------------------------------------------- patterns */

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const SCHEME = /\b[a-z][a-z0-9+.-]*:\/\//i;
const WWW = /\bwww\./i;
const DOMAIN =
  /\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|net|org|gh|io|co|me|ly|info|biz|online|site|xyz|app|dev|edu|gov|tv|us|uk|ng|ke|za|ca)\b/i;
/** Service domains people actually use to move a chat off-app. */
const SERVICE_DOMAIN =
  /\b(?:wa\.me|t\.me|instagram\.com|facebook\.com|fb\.com|twitter\.com|x\.com|tiktok\.com|snapchat\.com|bit\.ly|tinyurl\.com|t\.co|linktr\.ee)\b/i;

const PHONE_INTL = /\+233(?:[\s()\-.]*\d){9}/;
const PHONE_BARE_INTL = /(?<![\d])233(?:[\s()\-.]*\d){9}(?![\d])/;
const PHONE_LOCAL = /(?<![\d])0(?:[\s()\-.]*\d){9}(?![\d])/;

const HANDLE = /@[a-z][a-z0-9_.]{2,}/i;

const NUMBER_WORDS = new Set([
  "zero",
  "oh",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
]);

const ZERO_WIDTH = /[\u200B-\u200D\uFEFF]/g;

function normalize(raw: string): string {
  return raw.normalize("NFKC").replace(ZERO_WIDTH, "");
}

function hasSpelledPhone(text: string): boolean {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  let run = 0;
  for (const w of words) {
    run = NUMBER_WORDS.has(w) ? run + 1 : 0;
    if (run >= 7) return true;
  }
  return false;
}

/* ------------------------------------------------------------------ API */

/** Returns what was detected in `raw`, or null when the text is clean. */
export function findContactSharing(raw: string): ContactHit | null {
  if (!raw.trim()) return null;
  const text = normalize(raw);

  if (EMAIL.test(text)) return { kind: "email" };

  if (SCHEME.test(text) || WWW.test(text) || DOMAIN.test(text)) {
    return { kind: "link" };
  }
  // "wa . me" style evasion: check service domains with dot-spacing removed.
  const collapsed = text.replace(/\s*\.\s*/g, ".");
  if (collapsed !== text && SERVICE_DOMAIN.test(collapsed)) {
    return { kind: "link" };
  }

  if (
    PHONE_INTL.test(text) ||
    PHONE_BARE_INTL.test(text) ||
    PHONE_LOCAL.test(text)
  ) {
    return { kind: "phone" };
  }

  if (hasSpelledPhone(text)) return { kind: "spelled-phone" };

  if (HANDLE.test(text)) return { kind: "handle" };

  return null;
}

export function containsContactSharing(raw: string): boolean {
  return findContactSharing(raw) !== null;
}

/** Throws ContactSharingBlockedError when the text shares contact details. */
export function assertNoContactSharing(raw: string): void {
  const hit = findContactSharing(raw);
  if (hit) throw new ContactSharingBlockedError(hit);
}
