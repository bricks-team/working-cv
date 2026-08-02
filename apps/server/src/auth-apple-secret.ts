const BASE64URL_PLUS_RE = /\+/g;
const BASE64URL_SLASH_RE = /\//g;
const BASE64URL_PAD_RE = /=+$/;
const PEM_BEGIN_RE = /-----BEGIN PRIVATE KEY-----/;
const PEM_END_RE = /-----END PRIVATE KEY-----/;
const WHITESPACE_RE = /\s/g;
const APPLE_CLIENT_SECRET_TTL_SECONDS = 5 * 60;

export async function createAppleClientSecret({
  teamId,
  clientId,
  keyId,
  privateKey,
}: {
  teamId: string;
  clientId: string;
  keyId: string;
  privateKey: string;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  const header = { alg: "ES256", kid: keyId, typ: "JWT" };
  const payload = {
    iss: teamId,
    iat: now,
    exp: now + APPLE_CLIENT_SECRET_TTL_SECONDS,
    aud: "https://appleid.apple.com",
    sub: clientId,
  };

  const encodedHeader = base64url(JSON.stringify(header));
  const encodedPayload = base64url(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const key = importPkcs8Key(privateKey);
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    await key,
    new TextEncoder().encode(signingInput),
  );

  return `${signingInput}.${base64url(signature)}`;
}

function base64url(data: string | ArrayBuffer): string {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  let binary = "";
  const uint8 = new Uint8Array(bytes);
  for (const byte of uint8) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(BASE64URL_PLUS_RE, "-")
    .replace(BASE64URL_SLASH_RE, "_")
    .replace(BASE64URL_PAD_RE, "");
}

function importPkcs8Key(pem: string): Promise<CryptoKey> {
  const pemBody = pem.replace(PEM_BEGIN_RE, "").replace(PEM_END_RE, "").replace(WHITESPACE_RE, "");

  const binary = atob(pemBody);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return crypto.subtle.importKey(
    "pkcs8",
    bytes.buffer,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
}
