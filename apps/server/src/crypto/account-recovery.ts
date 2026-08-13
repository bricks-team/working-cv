const ALGORITHM = "AES-256-GCM";
const LEGACY_VERSION = 1;
const CURRENT_VERSION = 2;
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

function associatedData(userId: string, keyId: string, version: 1 | 2): Uint8Array {
  const value =
    version === LEGACY_VERSION
      ? { userId, version }
      : { keyId, purpose: "account-recovery", userId, version };
  return new TextEncoder().encode(JSON.stringify(value));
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

async function deriveWrappingKey(
  kekBase64: string,
  userId: string,
  keyId: string,
): Promise<CryptoKey> {
  const key = fromBase64(kekBase64);
  if (key.byteLength !== KEY_LENGTH) {
    throw new Error("Account recovery KEKs must be base64-encoded 256-bit keys");
  }
  const material = await crypto.subtle.importKey("raw", ownedBuffer(key), "HKDF", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    {
      hash: "SHA-256",
      info: ownedBuffer(new TextEncoder().encode(`working-cv/account-recovery/v2/${keyId}`)),
      name: "HKDF",
      salt: ownedBuffer(new TextEncoder().encode(userId)),
    },
    material,
    { length: 256, name: "AES-GCM" },
    false,
    ["decrypt", "encrypt"],
  );
}

export interface AccountRecoveryEnvelope {
  algorithm: typeof ALGORITHM;
  ciphertext: string;
  keyId: string;
  nonce: string;
  version: 1 | 2;
}

export async function wrapAccountRecoveryKey(
  documentKeyBase64: string,
  userId: string,
  kekBase64: string,
  keyId = "legacy-v1",
): Promise<AccountRecoveryEnvelope> {
  const documentKey = fromBase64(documentKeyBase64);
  if (documentKey.byteLength !== KEY_LENGTH) {
    throw new Error("Document key must be a base64-encoded 256-bit key");
  }
  const version = keyId === "legacy-v1" ? LEGACY_VERSION : CURRENT_VERSION;
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_LENGTH));
  const ciphertext = await crypto.subtle.encrypt(
    {
      additionalData: ownedBuffer(associatedData(userId, keyId, version)),
      iv: ownedBuffer(nonce),
      name: "AES-GCM",
    },
    version === LEGACY_VERSION
      ? await importKek(kekBase64)
      : await deriveWrappingKey(kekBase64, userId, keyId),
    ownedBuffer(documentKey),
  );
  return {
    algorithm: ALGORITHM,
    ciphertext: toBase64(new Uint8Array(ciphertext)),
    keyId,
    nonce: toBase64(nonce),
    version,
  };
}

export async function unwrapAccountRecoveryKey(
  envelope: AccountRecoveryEnvelope,
  userId: string,
  kekBase64: string,
): Promise<string> {
  if (
    envelope.algorithm !== ALGORITHM ||
    (envelope.version !== LEGACY_VERSION && envelope.version !== CURRENT_VERSION)
  ) {
    throw new Error("Unsupported account recovery envelope");
  }
  const plaintext = await crypto.subtle.decrypt(
    {
      additionalData: ownedBuffer(associatedData(userId, envelope.keyId, envelope.version)),
      iv: ownedBuffer(fromBase64(envelope.nonce)),
      name: "AES-GCM",
    },
    envelope.version === LEGACY_VERSION
      ? await importKek(kekBase64)
      : await deriveWrappingKey(kekBase64, userId, envelope.keyId),
    ownedBuffer(fromBase64(envelope.ciphertext)),
  );
  const key = new Uint8Array(plaintext);
  if (key.byteLength !== KEY_LENGTH) {
    throw new Error("Invalid account recovery key");
  }
  return toBase64(key);
}
