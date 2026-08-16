const ALGORITHM = "AES-GCM";
const ENVELOPE_VERSION = 1;
const KEY_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;
const NONCE_BYTES = 12;
type CryptoBytes = Uint8Array<ArrayBuffer>;

interface CvDocumentEnvelope {
  ciphertext: string;
  keyId: string;
  nonce: string;
  version: number;
}

export interface CvDocumentKeyringInput {
  activeKeyId: string;
  keys: Readonly<Record<string, string | undefined>>;
}

interface ParsedKeyring {
  activeKeyId: string;
  keys: Map<string, CryptoBytes>;
}

export interface CvDocumentCipher {
  decrypt(storedPayload: string, userId: string, documentVersion: number): Promise<string>;
  encrypt(payload: string, userId: string, documentVersion: number): Promise<string>;
}

function invalidConfiguration(): Error {
  return new Error("Invalid environment variables: CV document encryption keys");
}

function decodeBase64Url(value: string): CryptoBytes {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Invalid base64url");
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(value.replaceAll("-", "+").replaceAll("_", "/") + padding);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function encodeBase64Url(value: ArrayBuffer | Uint8Array): string {
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, expected: readonly string[]): boolean {
  const actual = Object.keys(value);
  return actual.length === expected.length && actual.every((key) => expected.includes(key));
}

export function parseCvDocumentKeyring(value: CvDocumentKeyringInput): ParsedKeyring {
  try {
    if (
      !isRecord(value) ||
      !hasOnlyKeys(value, ["activeKeyId", "keys"]) ||
      typeof value.activeKeyId !== "string" ||
      !KEY_ID_PATTERN.test(value.activeKeyId) ||
      !isRecord(value.keys)
    ) {
      throw invalidConfiguration();
    }

    const entries = Object.entries(value.keys).filter((entry): entry is [string, string] =>
      Boolean(entry[1]),
    );
    if (entries.length === 0 || entries.length > 8) throw invalidConfiguration();

    const keys = new Map<string, CryptoBytes>();
    for (const [keyId, encodedKey] of entries) {
      if (!KEY_ID_PATTERN.test(keyId) || typeof encodedKey !== "string") {
        throw invalidConfiguration();
      }
      const key = decodeBase64Url(encodedKey);
      if (key.byteLength !== 32 || encodeBase64Url(key) !== encodedKey) {
        throw invalidConfiguration();
      }
      keys.set(keyId, key);
    }
    if (!keys.has(value.activeKeyId)) throw invalidConfiguration();
    return { activeKeyId: value.activeKeyId, keys };
  } catch {
    throw invalidConfiguration();
  }
}

function parseEnvelope(value: string): CvDocumentEnvelope {
  const parsed: unknown = JSON.parse(value);
  if (
    !isRecord(parsed) ||
    !hasOnlyKeys(parsed, ["ciphertext", "keyId", "nonce", "version"]) ||
    parsed.version !== ENVELOPE_VERSION ||
    typeof parsed.keyId !== "string" ||
    !KEY_ID_PATTERN.test(parsed.keyId) ||
    typeof parsed.nonce !== "string" ||
    typeof parsed.ciphertext !== "string"
  ) {
    throw new Error("Invalid encrypted CV document");
  }
  const nonce = decodeBase64Url(parsed.nonce);
  const ciphertext = decodeBase64Url(parsed.ciphertext);
  if (nonce.byteLength !== NONCE_BYTES || ciphertext.byteLength < 16) {
    throw new Error("Invalid encrypted CV document");
  }
  return {
    ciphertext: parsed.ciphertext,
    keyId: parsed.keyId,
    nonce: parsed.nonce,
    version: parsed.version,
  };
}

export function encryptedCvDocumentKeyId(value: string): string | null {
  const parsed: unknown = JSON.parse(value);
  if (
    isRecord(parsed) &&
    !["ciphertext", "keyId", "nonce", "version"].some((key) => Object.hasOwn(parsed, key))
  ) {
    return null;
  }
  return parseEnvelope(value).keyId;
}

function additionalData(userId: string, documentVersion: number, keyId: string): CryptoBytes {
  return new TextEncoder().encode(
    `working-cv:cv-document:${ENVELOPE_VERSION}:${keyId}:${userId}:${documentVersion}`,
  );
}

async function importKey(value: CryptoBytes): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", value, { name: ALGORITHM }, false, ["decrypt", "encrypt"]);
}

export async function createCvDocumentCipher(
  keyringValue: CvDocumentKeyringInput,
): Promise<CvDocumentCipher> {
  const keyring = parseCvDocumentKeyring(keyringValue);
  const keys = new Map<string, CryptoKey>();
  await Promise.all(
    [...keyring.keys].map(async ([keyId, value]) => keys.set(keyId, await importKey(value))),
  );

  return {
    async decrypt(storedPayload, userId, documentVersion) {
      try {
        const envelope = parseEnvelope(storedPayload);
        const key = keys.get(envelope.keyId);
        if (!key) throw new Error("Unknown CV document key");
        const plaintext = await crypto.subtle.decrypt(
          {
            additionalData: additionalData(userId, documentVersion, envelope.keyId),
            iv: decodeBase64Url(envelope.nonce),
            name: ALGORITHM,
            tagLength: 128,
          },
          key,
          decodeBase64Url(envelope.ciphertext),
        );
        return new TextDecoder("utf-8", { fatal: true }).decode(plaintext);
      } catch {
        throw new Error("CV document could not be decrypted");
      }
    },
    async encrypt(payload, userId, documentVersion) {
      const keyId = keyring.activeKeyId;
      const key = keys.get(keyId);
      if (!key) throw invalidConfiguration();
      const nonce = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(NONCE_BYTES)));
      const ciphertext = await crypto.subtle.encrypt(
        {
          additionalData: additionalData(userId, documentVersion, keyId),
          iv: nonce,
          name: ALGORITHM,
          tagLength: 128,
        },
        key,
        new TextEncoder().encode(payload),
      );
      return JSON.stringify({
        ciphertext: encodeBase64Url(ciphertext),
        keyId,
        nonce: encodeBase64Url(nonce),
        version: ENVELOPE_VERSION,
      } satisfies CvDocumentEnvelope);
    },
  };
}
