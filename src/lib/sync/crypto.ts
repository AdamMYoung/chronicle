/**
 * Optional end-to-end encryption for backups and cloud sync.
 *
 * A passphrase is stretched with PBKDF2-SHA256 and used for AES-256-GCM via
 * the browser's Web Crypto API. The passphrase never leaves the device, so
 * the cloud provider (Google, Apple) only ever sees ciphertext.
 */
const ITERATIONS = 600_000;

export interface EncryptedEnvelope {
  format: "chronicle-encrypted";
  version: 1;
  kdf: { name: "PBKDF2"; hash: "SHA-256"; iterations: number; salt: string };
  cipher: { name: "AES-GCM"; iv: string };
  data: string;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function toB64(buf: ArrayBuffer | Uint8Array) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromB64(b64: string) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function deriveKey(passphrase: string, salt: Uint8Array, iterations: number) {
  const base = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptText(plain: string, passphrase: string): Promise<EncryptedEnvelope> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, ITERATIONS);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, enc.encode(plain));
  return {
    format: "chronicle-encrypted",
    version: 1,
    kdf: { name: "PBKDF2", hash: "SHA-256", iterations: ITERATIONS, salt: toB64(salt) },
    cipher: { name: "AES-GCM", iv: toB64(iv) },
    data: toB64(data),
  };
}

export class WrongPassphraseError extends Error {
  constructor() {
    super("That passphrase didn't unlock the backup.");
  }
}

export async function decryptText(envelope: EncryptedEnvelope, passphrase: string): Promise<string> {
  const key = await deriveKey(passphrase, fromB64(envelope.kdf.salt), envelope.kdf.iterations);
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromB64(envelope.cipher.iv) as BufferSource },
      key,
      fromB64(envelope.data) as BufferSource,
    );
    return dec.decode(plain);
  } catch {
    throw new WrongPassphraseError();
  }
}

export function isEncrypted(x: unknown): x is EncryptedEnvelope {
  return typeof x === "object" && x !== null && (x as { format?: string }).format === "chronicle-encrypted";
}
