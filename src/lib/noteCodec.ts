import LZString from "lz-string";
import type { NoteMode, NotePayload, AppLang } from "../types";

const HASH_PREFIX = "#note=";
const VALID_MODES: NoteMode[] = ["newyear", "friends", "crush"];
const VALID_LANGS: AppLang[] = ["en", "bn"];

export function sanitizePayload(raw: Partial<NotePayload>): NotePayload | null {
  if (!raw || typeof raw !== "object") return null;

  const mode = VALID_MODES.includes(raw.mode as NoteMode)
    ? (raw.mode as NoteMode)
    : "newyear";
  const lang = VALID_LANGS.includes(raw.lang as AppLang)
    ? (raw.lang as AppLang)
    : "en";

  const to = typeof raw.to === "string" ? raw.to.trim().slice(0, 40) : "";
  const note = typeof raw.note === "string" ? raw.note.trim().slice(0, 750) : "";
  if (!to || !note) return null;

  const from = typeof raw.from === "string" ? raw.from.trim().slice(0, 40) : "";
  const ask = typeof raw.ask === "boolean" ? raw.ask : mode !== "newyear";

  const cards = Array.isArray(raw.cards)
    ? raw.cards
        .slice(0, 4)
        .map((c) => (typeof c === "string" ? c.trim().slice(0, 120) : ""))
    : undefined;

  // Intentionally omit cardImages (base64 data URLs) so stateless share links stay compact.
  return {
    v: 1,
    mode,
    lang,
    to,
    from,
    note,
    ask,
    ...(cards && cards.some(Boolean) ? { cards } : {}),
  };
}

export function encodeNoteToUrl(payload: NotePayload): string {
  const clean = sanitizePayload(payload);
  if (!clean) {
    throw new Error("Recipient name and letter message are required.");
  }
  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(clean));
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}${HASH_PREFIX}${compressed}`;
}

export function readNoteFromHash(
  hash: string = window.location.hash,
): { status: "none" } | { status: "ok"; payload: NotePayload } | { status: "invalid" } {
  if (!hash || !hash.startsWith(HASH_PREFIX)) {
    return { status: "none" };
  }

  try {
    const encoded = hash.slice(HASH_PREFIX.length).trim();
    if (!encoded) return { status: "invalid" };
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return { status: "invalid" };
    const parsed = JSON.parse(json) as Partial<NotePayload>;
    const sanitized = sanitizePayload(parsed);
    if (!sanitized) return { status: "invalid" };
    return { status: "ok", payload: sanitized };
  } catch {
    return { status: "invalid" };
  }
}

export function clearNoteHash() {
  const isNotePath = /^\/(?:foryou|for)\//.test(window.location.pathname);
  const params = new URLSearchParams(window.location.search);
  const hasNoteQuery = params.has("foryou") || params.has("for");
  if (window.location.hash || isNotePath || hasNoteQuery) {
    params.delete("foryou");
    params.delete("for");
    const nextPath = isNotePath ? "/" : window.location.pathname;
    const queryString = params.toString();
    const nextUrl = queryString ? `${nextPath}?${queryString}` : nextPath;
    window.history.replaceState(null, "", nextUrl);
  }
}
