import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import { readNoteFromHash } from "./noteCodec";
import {
  decryptReplyPayload,
  encryptReplyPayload,
  generateInboxKeyPair,
  importPrivateKey,
  isValidBase64UrlKey,
  type EncryptedReplyEnvelope,
} from "./replyCrypto";
import type {
  CloudNoteDraft,
  CustomChoiceDef,
  InboxRecord,
  InboxResponseItem,
  NotePayload,
  NoteReplyPayload,
  SentNoteEntry,
} from "../types";

const SENT_NOTES_STORAGE_KEY = "a_little_note_2027_sent_v1";
const OPENED_SESSION_PREFIX = "a_little_note_opened_";
const openedInMemory = new Set<string>();
const noteCache = new Map<string, NotePayload>();
const photoCache = new Map<string, string[]>();
const audioCache = new Map<string, string>();

const ID_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_";
const PRETTY_RANDOM_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function generateCapabilityId(length = 24): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

function generateLowerCode(length = 12): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += PRETTY_RANDOM_ALPHABET[bytes[i] % PRETTY_RANDOM_ALPHABET.length];
  }
  return out;
}

export function slugifyRecipientName(name: string): string {
  const ascii = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 18)
    .replace(/-+$/g, "");
  return ascii || "note";
}

export function generatePrettyNoteId(recipientName: string): string {
  const slug = slugifyRecipientName(recipientName);
  // Keep random entropy strong (>= 10 lowercase base32 chars) AND total length >= 16 for Firestore rules
  const codeLen = Math.max(10, 17 - slug.length);
  return `${slug}-${generateLowerCode(codeLen)}`;
}

export function isValidCapabilityId(id: string): boolean {
  return (
    typeof id === "string" &&
    id.length >= 16 &&
    id.length <= 64 &&
    /^[a-zA-Z0-9_-]+$/.test(id)
  );
}

function safeDecodeURIComponent(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export function buildShareUrl(noteId: string): string {
  return `${window.location.origin}/?foryou=${encodeURIComponent(noteId)}`;
}

export function buildInboxUrl(inboxKey: string, privateKey?: string): string {
  const base = `${window.location.origin}/#inbox/${encodeURIComponent(inboxKey)}`;
  if (privateKey && isValidBase64UrlKey(privateKey)) {
    return `${base}.${privateKey}`;
  }
  return base;
}

export type ParsedHashRoute =
  | { type: "none" }
  | { type: "open-cloud"; noteId: string }
  | { type: "open-legacy"; payload: NotePayload }
  | { type: "inbox"; inboxKey: string; privateKey?: string }
  | { type: "my-notes" }
  | { type: "invalid" };

function parseNoteIdCandidate(raw: string | null | undefined): ParsedHashRoute {
  if (!raw) return { type: "invalid" };
  const decoded = safeDecodeURIComponent(raw.trim());
  if (!decoded) return { type: "invalid" };
  // Strip accidental trailing punctuation from forwarded chat messages
  const cleaned = decoded.replace(/[.,;!?/)]+$/, "");
  return isValidCapabilityId(cleaned)
    ? { type: "open-cloud", noteId: cleaned }
    : { type: "invalid" };
}

export function parseAppRoute(
  pathname: string = window.location.pathname,
  search: string = window.location.search,
  hash: string = window.location.hash,
): ParsedHashRoute {
  // 1. Primary universal format: /?foryou=<noteId> (or /?for=<noteId>)
  //    Always serves index.html on every host (AI Studio, Vercel, Netlify, mobile WebViews)
  if (search) {
    const params = new URLSearchParams(search);
    const queryNoteId = params.get("foryou") ?? params.get("for");
    if (queryNoteId !== null) {
      return parseNoteIdCandidate(queryNoteId);
    }
  }

  // 2. Clean path format: /foryou/<noteId> (or /for/<noteId>) for SPA hosts like Vercel
  const cleanPath = pathname.replace(/\/+$/, "");
  const pathMatch = cleanPath.match(/^\/(?:foryou|for)\/([^/]+)$/);
  if (pathMatch) {
    return parseNoteIdCandidate(pathMatch[1]);
  }

  // 3. Hash formats: #/foryou/<id>, #foryou/<id>, #open/<id>, #inbox/..., #my-notes, #note=...
  return parseAppHash(hash);
}

export function parseAppHash(hash: string = window.location.hash): ParsedHashRoute {
  if (!hash || hash === "#") return { type: "none" };

  if (hash === "#my-notes") {
    return { type: "my-notes" };
  }

  const hashForYouMatch = hash.match(/^#\/?(?:foryou|for)\/([^/]+)$/);
  if (hashForYouMatch) {
    return parseNoteIdCandidate(hashForYouMatch[1]);
  }

  if (hash.startsWith("#open/")) {
    return parseNoteIdCandidate(hash.slice("#open/".length));
  }

  if (hash.startsWith("#inbox/")) {
    const rawTail = safeDecodeURIComponent(hash.slice("#inbox/".length).trim());
    if (!rawTail) return { type: "invalid" };
    const dotIndex = rawTail.indexOf(".");
    if (dotIndex === -1) {
      return isValidCapabilityId(rawTail)
        ? { type: "inbox", inboxKey: rawTail }
        : { type: "invalid" };
    }
    const inboxKey = rawTail.slice(0, dotIndex);
    const maybeKey = rawTail.slice(dotIndex + 1);
    if (!isValidCapabilityId(inboxKey)) return { type: "invalid" };
    return {
      type: "inbox",
      inboxKey,
      privateKey: isValidBase64UrlKey(maybeKey) ? maybeKey : undefined,
    };
  }

  if (hash.startsWith("#note=")) {
    const legacy = readNoteFromHash(hash);
    if (legacy.status === "ok") {
      return { type: "open-legacy", payload: legacy.payload };
    }
    if (legacy.status === "invalid") {
      return { type: "invalid" };
    }
  }

  return { type: "none" };
}

function normalizeFour(list: string[], maxLen: number): string[] {
  return [0, 1, 2, 3].map((idx) => (list[idx] ?? "").trim().slice(0, maxLen));
}

function normalizeChoices(choices: CustomChoiceDef[]): CustomChoiceDef[] {
  if (!choices || choices.length !== 3) return [];
  return choices.map((c) => ({
    id: c.id,
    title: c.title.trim().slice(0, 60) || c.id,
    subtitle: c.subtitle.trim().slice(0, 80),
    description: c.description.trim().slice(0, 220),
    tabLabel: c.tabLabel.trim().slice(0, 30) || c.title.trim().slice(0, 30) || c.id,
  }));
}

export interface SaveNoteResult {
  noteId: string;
  inboxKey: string;
  privateKey: string;
  shareUrl: string;
  inboxUrl: string;
  payload: NotePayload;
}

export async function saveNoteToCloud(draft: CloudNoteDraft): Promise<SaveNoteResult> {
  const noteId = generatePrettyNoteId(draft.to);
  let inboxKey = generateCapabilityId(26);
  if (inboxKey === noteId) {
    inboxKey = generateCapabilityId(28);
  }

  // Generate ephemeral RSA-OAEP-256 keypair. Only PUBLIC key goes to Firestore!
  const { publicKeySpki, privateKeyPkcs8 } = await generateInboxKeyPair();

  const to = draft.to.trim().slice(0, 40);
  const noteText = draft.note.trim().slice(0, 800);
  if (!to || !noteText) {
    throw new Error("Recipient name and letter message are required.");
  }

  const isAnonymous = Boolean(draft.isAnonymous);
  const from = isAnonymous ? "" : draft.from.trim().slice(0, 40);
  const anonymousHint = isAnonymous ? draft.anonymousHint.trim().slice(0, 120) : "";
  const envelopeHeading = draft.envelopeHeading.trim().slice(0, 90);
  const cardTitles = normalizeFour(draft.cardTitles, 60);
  const cardCaptions = normalizeFour(draft.cardCaptions, 140);
  const cardBackNotes = normalizeFour(draft.cardBackNotes, 220);
  const customChoices = normalizeChoices(draft.customChoices);

  const photoSlots: string[] = [];
  const validPhotos: Array<{ slot: number; slotId: string; dataUrl: string }> = [];
  [0, 1, 2, 3].forEach((slot) => {
    const img = draft.cardImages[slot]?.trim() ?? "";
    if (img.startsWith("data:image/jpeg;base64,") && img.length <= 180000) {
      const slotId = String(slot);
      photoSlots.push(slotId);
      validPhotos.push({ slot, slotId, dataUrl: img });
    }
  });

  const validAudio =
    draft.audio &&
    draft.audio.chunks.length >= 1 &&
    draft.audio.chunks.length <= 4 &&
    draft.audio.chunks.every((ch) => ch.length >= 16 && ch.length <= 600000)
      ? draft.audio
      : null;

  const batch = writeBatch(db);
  const noteRef = doc(db, "notes", noteId);
  batch.set(noteRef, {
    v: 2,
    mode: draft.mode,
    lang: draft.lang,
    to,
    isAnonymous,
    from,
    anonymousHint,
    envelopeHeading,
    note: noteText,
    ask: Boolean(draft.ask),
    cardTitles,
    cardCaptions,
    cardBackNotes,
    photoSlots,
    customChoices,
    replyBoxId: inboxKey,
    replyPublicKey: publicKeySpki,
    ...(validAudio
      ? {
          hasAudio: true,
          audioName: validAudio.name.slice(0, 80),
          audioMime: validAudio.mimeType,
          audioChunks: validAudio.chunks.length,
        }
      : {}),
    createdAt: serverTimestamp(),
  });

  for (const photo of validPhotos) {
    const photoRef = doc(db, "notes", noteId, "photos", photo.slotId);
    batch.set(photoRef, {
      noteId,
      slot: photo.slot,
      dataUrl: photo.dataUrl,
      createdAt: serverTimestamp(),
    });
  }

  if (validAudio) {
    validAudio.chunks.forEach((chunkData, index) => {
      const chunkRef = doc(db, "notes", noteId, "audio", String(index));
      batch.set(chunkRef, {
        noteId,
        index,
        data: chunkData,
        createdAt: serverTimestamp(),
      });
    });
  }

  const inboxRef = doc(db, "inboxes", inboxKey);
  batch.set(inboxRef, {
    noteId,
    recipientName: to,
    mode: draft.mode,
    lang: draft.lang,
    isAnonymous,
    encrypted: true,
    status: "sent",
    openCount: 0,
    replyCount: 0,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `notes/${noteId}`);
  }

  saveSentNoteLocal({
    noteId,
    inboxKey,
    privateKey: privateKeyPkcs8,
    recipientName: to,
    mode: draft.mode,
    lang: draft.lang,
    isAnonymous,
    createdAtMs: Date.now(),
  });

  const payload: NotePayload = {
    v: 2,
    noteId,
    replyBoxId: inboxKey,
    replyPublicKey: publicKeySpki,
    mode: draft.mode,
    lang: draft.lang,
    to,
    isAnonymous,
    from,
    anonymousHint,
    envelopeHeading,
    note: noteText,
    ask: Boolean(draft.ask),
    cardTitles,
    cardCaptions,
    cardBackNotes,
    cardImages: draft.cardImages,
    photoSlots,
    customChoices,
    ...(validAudio
      ? {
          hasAudio: true,
          audioName: validAudio.name,
          audioMime: validAudio.mimeType,
          audioChunks: validAudio.chunks.length,
          audioDataUrl: validAudio.previewDataUrl,
        }
      : {}),
  };

  return {
    noteId,
    inboxKey,
    privateKey: privateKeyPkcs8,
    shareUrl: buildShareUrl(noteId),
    inboxUrl: buildInboxUrl(inboxKey, privateKeyPkcs8),
    payload,
  };
}

export async function fetchNoteFromCloud(noteId: string): Promise<NotePayload | null> {
  if (!isValidCapabilityId(noteId)) return null;
  const cached = noteCache.get(noteId);
  if (cached) return { ...cached };
  const path = `notes/${noteId}`;
  try {
    const snap = await getDoc(doc(db, "notes", noteId));
    if (!snap.exists()) return null;
    const data = snap.data();
    const payload: NotePayload = {
      v: 2,
      noteId,
      replyBoxId: typeof data.replyBoxId === "string" ? data.replyBoxId : undefined,
      replyPublicKey:
        typeof data.replyPublicKey === "string" ? data.replyPublicKey : undefined,
      mode: data.mode,
      lang: data.lang,
      to: String(data.to || ""),
      isAnonymous: Boolean(data.isAnonymous),
      from: String(data.from || ""),
      anonymousHint: String(data.anonymousHint || ""),
      envelopeHeading: String(data.envelopeHeading || ""),
      note: String(data.note || ""),
      ask: Boolean(data.ask),
      cardTitles: Array.isArray(data.cardTitles) ? data.cardTitles : ["", "", "", ""],
      cardCaptions: Array.isArray(data.cardCaptions)
        ? data.cardCaptions
        : ["", "", "", ""],
      cardBackNotes: Array.isArray(data.cardBackNotes)
        ? data.cardBackNotes
        : ["", "", "", ""],
      photoSlots: Array.isArray(data.photoSlots) ? data.photoSlots : [],
      customChoices: Array.isArray(data.customChoices) ? data.customChoices : [],
      hasAudio: Boolean(data.hasAudio),
      audioName: typeof data.audioName === "string" ? data.audioName : undefined,
      audioMime:
        typeof data.audioMime === "string"
          ? (data.audioMime as NotePayload["audioMime"])
          : undefined,
      audioChunks:
        typeof data.audioChunks === "number" ? data.audioChunks : undefined,
    };
    noteCache.set(noteId, payload);
    return { ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchNotePhotosFromCloud(
  noteId: string,
  photoSlots: string[],
): Promise<string[]> {
  const result = ["", "", "", ""];
  if (!isValidCapabilityId(noteId) || !photoSlots.length) return result;
  const cached = photoCache.get(noteId);
  if (cached) return [...cached];

  const validSlots = photoSlots.filter((s) => /^[0-3]$/.test(s));
  await Promise.all(
    validSlots.map(async (slotId) => {
      const path = `notes/${noteId}/photos/${slotId}`;
      try {
        const snap = await getDoc(doc(db, "notes", noteId, "photos", slotId));
        if (snap.exists()) {
          const data = snap.data();
          if (typeof data.dataUrl === "string") {
            result[Number(slotId)] = data.dataUrl;
          }
        }
      } catch (error) {
        console.error(`Failed loading photo slot ${path}:`, error);
      }
    }),
  );

  if (result.some(Boolean)) {
    photoCache.set(noteId, result);
  }
  return result;
}

export async function fetchNoteAudioFromCloud(
  noteId: string,
  audioMime: string,
  audioChunks: number,
): Promise<string | null> {
  if (
    !isValidCapabilityId(noteId) ||
    !audioMime ||
    audioChunks < 1 ||
    audioChunks > 4
  ) {
    return null;
  }

  const cached = audioCache.get(noteId);
  if (cached) return cached;

  try {
    const parts = await Promise.all(
      Array.from({ length: audioChunks }, async (_, index) => {
        const snap = await getDoc(
          doc(db, "notes", noteId, "audio", String(index)),
        );
        if (!snap.exists()) return null;
        const data = snap.data();
        return typeof data.data === "string" ? data.data : null;
      }),
    );

    if (parts.some((p) => !p)) {
      return null;
    }

    const dataUrl = `data:${audioMime};base64,${parts.join("")}`;
    audioCache.set(noteId, dataUrl);
    return dataUrl;
  } catch (error) {
    console.error(`Failed loading audio for note ${noteId}:`, error);
    return null;
  }
}

export async function markNoteOpened(replyBoxId: string): Promise<void> {
  if (!isValidCapabilityId(replyBoxId)) return;
  if (openedInMemory.has(replyBoxId)) return;
  openedInMemory.add(replyBoxId);
  const sessionKey = `${OPENED_SESSION_PREFIX}${replyBoxId}`;
  try {
    if (window.sessionStorage.getItem(sessionKey)) return;
  } catch {
    // ignore storage restriction
  }

  const inboxRef = doc(db, "inboxes", replyBoxId);
  try {
    const snap = await getDoc(inboxRef);
    if (!snap.exists()) return;
    const data = snap.data();
    if (!data.encrypted) {
      // Legacy unencrypted note: skip write under hardened rules
      return;
    }

    if (data.status === "sent") {
      await updateDoc(inboxRef, {
        status: "opened",
        openCount: increment(1),
        firstOpenedAt: serverTimestamp(),
        openedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(inboxRef, {
        openCount: increment(1),
        openedAt: serverTimestamp(),
      });
    }

    try {
      window.sessionStorage.setItem(sessionKey, "1");
    } catch {
      // ignore
    }
  } catch {
    // Non-blocking status ping: never interrupt recipient reading the envelope
  }
}

export async function submitNoteReply(
  replyBoxId: string,
  noteId: string,
  replyPublicKey: string,
  reply: NoteReplyPayload,
): Promise<string> {
  if (!isValidCapabilityId(replyBoxId) || !isValidCapabilityId(noteId)) {
    throw new Error("Invalid reply inbox reference.");
  }
  if (!replyPublicKey || replyPublicKey.length < 200) {
    throw new Error("This legacy note no longer accepts encrypted replies.");
  }

  const sanitizedReply: NoteReplyPayload = {
    choiceId: reply.choiceId,
    choiceTitle: reply.choiceTitle.trim().slice(0, 80) || reply.choiceId,
    guestName: reply.guestName.trim().slice(0, 40) || "Guest",
    preferredDate: reply.preferredDate.trim().slice(0, 20),
    preferredTime: reply.preferredTime.trim().slice(0, 20),
    preferredPlace: reply.preferredPlace.trim().slice(0, 100),
    message: reply.message.trim().slice(0, 500),
  };

  const encryptedEnvelope: EncryptedReplyEnvelope = await encryptReplyPayload(
    replyPublicKey,
    sanitizedReply,
  );

  const responseId = generateCapabilityId(24);
  const path = `inboxes/${replyBoxId}/responses/${responseId}`;
  const batch = writeBatch(db);

  const responseRef = doc(db, "inboxes", replyBoxId, "responses", responseId);
  batch.set(responseRef, {
    inboxKey: replyBoxId,
    noteId,
    alg: encryptedEnvelope.alg,
    ciphertext: encryptedEnvelope.ciphertext,
    iv: encryptedEnvelope.iv,
    wrappedKey: encryptedEnvelope.wrappedKey,
    createdAt: serverTimestamp(),
  });

  const inboxRef = doc(db, "inboxes", replyBoxId);
  batch.update(inboxRef, {
    status: "replied",
    replyCount: increment(1),
    repliedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return responseId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function toMs(val: unknown): number | null {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === "object" && "toMillis" in val) {
    const fn = (val as { toMillis?: () => number }).toMillis;
    if (typeof fn === "function") return fn();
  }
  return null;
}

export function subscribeToInbox(
  inboxKey: string,
  onData: (record: InboxRecord | null) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `inboxes/${inboxKey}`;
  return onSnapshot(
    doc(db, "inboxes", inboxKey),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        inboxKey,
        noteId: String(d.noteId || ""),
        recipientName: String(d.recipientName || ""),
        mode: d.mode,
        lang: d.lang,
        isAnonymous: Boolean(d.isAnonymous),
        encrypted: Boolean(d.encrypted),
        status: d.status,
        openCount: typeof d.openCount === "number" ? d.openCount : d.status === "sent" ? 0 : 1,
        replyCount: typeof d.replyCount === "number" ? d.replyCount : d.reply ? 1 : 0,
        createdAtMs: toMs(d.createdAt),
        firstOpenedAtMs: toMs(d.firstOpenedAt) ?? toMs(d.openedAt),
        openedAtMs: toMs(d.openedAt),
        repliedAtMs: toMs(d.repliedAt),
        reply: d.reply as NoteReplyPayload | undefined,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToInboxResponses(
  inboxKey: string,
  privateKeyB64Url: string,
  onData: (items: InboxResponseItem[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `inboxes/${inboxKey}/responses`;
  let cancelled = false;
  let unsub: Unsubscribe | null = null;

  void (async () => {
    let cryptoKey: CryptoKey;
    try {
      cryptoKey = await importPrivateKey(privateKeyB64Url);
    } catch (err) {
      if (!cancelled) {
        onError(
          err instanceof Error
            ? err
            : new Error("Invalid decryption key in this inbox link."),
        );
      }
      return;
    }

    if (cancelled) return;

    const q = query(
      collection(db, "inboxes", inboxKey, "responses"),
      orderBy("createdAt", "desc"),
      limit(50),
    );

    unsub = onSnapshot(
      q,
      (snapshot) => {
        void (async () => {
          const decrypted: InboxResponseItem[] = [];
          for (const docSnap of snapshot.docs) {
            const d = docSnap.data();
            try {
              const reply = await decryptReplyPayload<NoteReplyPayload>(cryptoKey, {
                alg: "RSA-OAEP-256+AES-256-GCM",
                ciphertext: String(d.ciphertext || ""),
                iv: String(d.iv || ""),
                wrappedKey: String(d.wrappedKey || ""),
              });
              decrypted.push({
                responseId: docSnap.id,
                createdAtMs: toMs(d.createdAt),
                reply,
              });
            } catch {
              // Skip unreadable/corrupted entry instead of breaking the whole inbox
              console.warn(`Could not decrypt response ${docSnap.id}`);
            }
          }
          if (!cancelled) {
            onData(decrypted);
          }
        })();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          if (!cancelled) {
            onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
      },
    );
  })();

  return () => {
    cancelled = true;
    if (unsub) unsub();
  };
}

// Local device convenience registry for Person A ("My Sent Notes")
export function getSentNotesLocal(): SentNoteEntry[] {
  try {
    const raw = window.localStorage.getItem(SENT_NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SentNoteEntry =>
        Boolean(item) &&
        typeof item.noteId === "string" &&
        typeof item.inboxKey === "string",
    );
  } catch {
    return [];
  }
}

export function findLocalPrivateKey(inboxKey: string): string | undefined {
  const match = getSentNotesLocal().find((e) => e.inboxKey === inboxKey);
  return match?.privateKey;
}

export function saveSentNoteLocal(entry: SentNoteEntry): void {
  try {
    const existing = getSentNotesLocal().filter((e) => e.noteId !== entry.noteId);
    const next = [entry, ...existing].slice(0, 30);
    window.localStorage.setItem(SENT_NOTES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota/private mode errors
  }
}

export function removeSentNoteLocal(noteId: string): void {
  try {
    const next = getSentNotesLocal().filter((e) => e.noteId !== noteId);
    window.localStorage.setItem(SENT_NOTES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
