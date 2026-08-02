const ALGORITHM = "AES-256-GCM";
const VERSION = 1;
const KEY_LENGTH = 32;
const NONCE_LENGTH = 12;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function ownedBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function associatedData(userId: string): Uint8Array {
  return new TextEncoder().encode(JSON.stringify({ userId, version: VERSION }));
}

async function importKek(kekBase64: string): Promise<CryptoKey> {
  const key = fromBase64(kekBase64);
  if (key.byteLength !== KEY_LENGTH) {
    throw new Error("ACCOUNT_RECOVERY_KEK must be a base64-encoded 256-bit key");
  }
  return crypto.subtle.importKey("raw", ownedBuffer(key), { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

export interface AccountRecoveryEnvelope {
  algorithm: typeof ALGORITHM;
  ciphertext: string;
  nonce: string;
  version: typeof VERSION;
}

export async function wrapAccountRecoveryKey(
  documentKeyBase64: string,
  userId: string,
  kekBase64: string,
): Promise<AccountRecoveryEnvelope> {
  const documentKey = fromBase64(documentKeyBase64);
  if (documentKey.byteLength !== KEY_LENGTH) {
    throw new Error("Document key must be a base64-encoded 256-bit key");
  }
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_LENGTH));
  const ciphertext = await crypto.subtle.encrypt(
    {
      additionalData: ownedBuffer(associatedData(userId)),
      iv: ownedBuffer(nonce),
      name: "AES-GCM",
    },
    await importKek(kekBase64),
    ownedBuffer(documentKey),
  );
  return {
    algorithm: ALGORITHM,
    ciphertext: toBase64(new Uint8Array(ciphertext)),
    nonce: toBase64(nonce),
    version: VERSION,
  };
}

export async function unwrapAccountRecoveryKey(
  envelope: AccountRecoveryEnvelope,
  userId: string,
  kekBase64: string,
): Promise<string> {
  if (envelope.algorithm !== ALGORITHM || envelope.version !== VERSION) {
    throw new Error("Unsupported account recovery envelope");
  }
  const plaintext = await crypto.subtle.decrypt(
    {
      additionalData: ownedBuffer(associatedData(userId)),
      iv: ownedBuffer(fromBase64(envelope.nonce)),
      name: "AES-GCM",
    },
    await importKek(kekBase64),
    ownedBuffer(fromBase64(envelope.ciphertext)),
  );
  const key = new Uint8Array(plaintext);
  if (key.byteLength !== KEY_LENGTH) {
    throw new Error("Invalid account recovery key");
  }
  return toBase64(key);
}
