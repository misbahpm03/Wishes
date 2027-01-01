/**
 * Client-side hybrid encryption for private inbox replies (Web Crypto API).
 *
 * - Person A generates an ephemeral RSA-OAEP (2048-bit, SHA-256) keypair when sealing a note.
 * - Only the PUBLIC key (SPKI base64) is saved in Firestore inside notes/{noteId}.
 * - The PRIVATE key (PKCS8 base64url) stays ONLY in Person A's Secret Inbox URL
 *   (#inbox/<inboxKey>.<privateKey>) and in Person A's localStorage.
 * - Every respondent encrypts their reply with a fresh AES-GCM (256-bit) key wrapped
 *   with the public key. Firestore never stores plaintext replies for new notes.
 */

export interface EncryptedReplyEnvelope {
  alg: "RSA-OAEP-256+AES-256-GCM";
  ciphertext: string; // base64
  iv: string; // base64 (12 bytes)
  wrappedKey: string; // base64 (256 bytes for RSA-2048)
}

export interface InboxKeyPair {
  publicKeySpki: string; // base64 (stored in notes/{noteId})
  privateKeyPkcs8: string; // base64url (NEVER stored in Firestore)
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toBase64Url(b64: string): string {
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(b64url: string): string {
  const normalized = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  return normalized + "=".repeat(padLen);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

export function isValidBase64UrlKey(value: string): boolean {
  return (
    typeof value === "string" &&
    value.length >= 200 &&
    value.length <= 2400 &&
    /^[a-zA-Z0-9_-]+$/.test(value)
  );
}

export function isCryptoAvailable(): boolean {
  return typeof globalThis !== "undefined" && Boolean(globalThis.crypto?.subtle);
}

export async function generateInboxKeyPair(): Promise<InboxKeyPair> {
  if (!isCryptoAvailable()) {
    throw new Error("Secure browser encryption is unavailable on this device.");
  }

  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"],
  );

  const spki = await crypto.subtle.exportKey("spki", keyPair.publicKey);
  const pkcs8 = await crypto.subtle.exportKey("pkcs8", keyPair.privateKey);

  return {
    publicKeySpki: bytesToBase64(new Uint8Array(spki)),
    privateKeyPkcs8: toBase64Url(bytesToBase64(new Uint8Array(pkcs8))),
  };
}

export async function encryptReplyPayload<T extends object>(
  publicKeySpki: string,
  payload: T,
): Promise<EncryptedReplyEnvelope> {
  if (!isCryptoAvailable()) {
    throw new Error("Secure browser encryption is unavailable on this device.");
  }

  const publicKeyBytes = base64ToBytes(publicKeySpki);
  const publicKey = await crypto.subtle.importKey(
    "spki",
    toArrayBuffer(publicKeyBytes),
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["encrypt"],
  );

  const aesKey = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt"],
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertextBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(plaintext),
  );

  const rawAesKey = await crypto.subtle.exportKey("raw", aesKey);
  const wrappedKeyBuf = await crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    publicKey,
    rawAesKey,
  );

  return {
    alg: "RSA-OAEP-256+AES-256-GCM",
    ciphertext: bytesToBase64(new Uint8Array(ciphertextBuf)),
    iv: bytesToBase64(iv),
    wrappedKey: bytesToBase64(new Uint8Array(wrappedKeyBuf)),
  };
}

export async function importPrivateKey(privateKeyB64Url: string): Promise<CryptoKey> {
  if (!isCryptoAvailable()) {
    throw new Error("Secure browser encryption is unavailable on this device.");
  }
  const pkcs8Bytes = base64ToBytes(fromBase64Url(privateKeyB64Url));
  return crypto.subtle.importKey(
    "pkcs8",
    toArrayBuffer(pkcs8Bytes),
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["decrypt"],
  );
}

export async function decryptReplyPayload<T>(
  privateKey: CryptoKey,
  envelope: EncryptedReplyEnvelope,
): Promise<T> {
  const wrappedBytes = base64ToBytes(envelope.wrappedKey);
  const rawAesKey = await crypto.subtle.decrypt(
    { name: "RSA-OAEP" },
    privateKey,
    toArrayBuffer(wrappedBytes),
  );

  const aesKey = await crypto.subtle.importKey(
    "raw",
    rawAesKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );

  const ivBytes = base64ToBytes(envelope.iv);
  const cipherBytes = base64ToBytes(envelope.ciphertext);
  const plainBuf = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(ivBytes) },
    aesKey,
    toArrayBuffer(cipherBytes),
  );

  const decoded = new TextDecoder().decode(plainBuf);
  return JSON.parse(decoded) as T;
}
