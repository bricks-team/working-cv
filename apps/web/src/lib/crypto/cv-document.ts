import { isEmploymentType, type EmploymentType } from "~/lib/types";

interface CvLink {
  label: string;
  url: string;
}

export interface CvProfile {
  bio?: string | null;
  displayName?: string | null;
  headline?: string | null;
  links?: CvLink[];
  location?: string | null;
  showExperienceTimeline?: boolean;
  website?: string | null;
}

export interface CvPosition {
  company: string;
  companyId?: string;
  description?: string | null;
  endDate?: string | null;
  employmentType: EmploymentType;
  id: string;
  location?: string | null;
  role: string;
  showInCv: boolean;
  startDate: string;
}

export interface CvEducation {
  degree?: string | null;
  description?: string | null;
  endDate?: string | null;
  fieldOfStudy?: string | null;
  id: string;
  institution: string;
  institutionId?: string;
  location?: string | null;
  showInCv: boolean;
  startDate?: string | null;
}

export interface CvCertification {
  credentialId?: string | null;
  endDate?: string | null;
  id: string;
  issuer: string;
  name: string;
  showInCv: boolean;
  startDate?: string | null;
  url?: string | null;
}

export interface CvProject {
  description?: string | null;
  endDate?: string | null;
  id: string;
  kind?: string | null;
  showInCv: boolean;
  startDate?: string | null;
  tags?: string[];
  title: string;
  url?: string | null;
}

export interface CvDocument {
  certificationOrder?: string[];
  certifications?: CvCertification[];
  educationOrder?: string[];
  educations?: CvEducation[];
  profile: CvProfile | null;
  positions: CvPosition[];
  projects: CvProject[];
  positionOrder: string[];
  projectOrder: string[];
}

export interface EncryptedDocumentEnvelope {
  algorithm: "AES-256-GCM";
  ciphertext: string;
  nonce: string;
  ownerId: string;
  schemaVersion: number;
  version: 1;
}

const DOCUMENT_ENVELOPE_VERSION = 1;
const DOCUMENT_SCHEMA_VERSION = 1;
const DOCUMENT_KEY_LENGTH = 256;
const DOCUMENT_NONCE_LENGTH = 12;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const base64Pattern = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertString(value: unknown, message: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(message);
  }

  return value;
}

function assertNumber(value: unknown, expected: number, message: string): number {
  if (value !== expected) {
    throw new Error(message);
  }

  return value;
}

function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }

  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }

  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  if (!base64Pattern.test(value)) {
    throw new Error("Malformed envelope: invalid base64");
  }

  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(value, "base64"));
  }

  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function toOwnedArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function encodeJson(value: unknown): Uint8Array {
  return textEncoder.encode(JSON.stringify(value));
}

function decodeJson<T>(bytes: ArrayBuffer): T {
  return JSON.parse(textDecoder.decode(bytes)) as T;
}

function createAuthenticatedMetadata(ownerId: string): Uint8Array {
  return encodeJson({
    ownerId,
    schemaVersion: DOCUMENT_SCHEMA_VERSION,
    version: DOCUMENT_ENVELOPE_VERSION,
  });
}

function normalizeDocument(document: CvDocument): CvDocument {
  return JSON.parse(JSON.stringify(document)) as CvDocument;
}

const positionKeys = new Set([
  "company",
  "companyId",
  "description",
  "endDate",
  "employmentType",
  "id",
  "location",
  "role",
  "showInCv",
  "startDate",
]);

const educationKeys = new Set([
  "degree",
  "description",
  "endDate",
  "fieldOfStudy",
  "id",
  "institution",
  "institutionId",
  "location",
  "showInCv",
  "startDate",
]);

const certificationKeys = new Set([
  "credentialId",
  "endDate",
  "id",
  "issuer",
  "name",
  "showInCv",
  "startDate",
  "url",
]);

const projectKeys = new Set([
  "description",
  "endDate",
  "id",
  "kind",
  "showInCv",
  "startDate",
  "tags",
  "title",
  "url",
]);

function hasOnlyKeys(value: Record<string, unknown>, allowedKeys: ReadonlySet<string>): boolean {
  return Object.keys(value).every((key) => allowedKeys.has(key));
}

function assertDocument(value: unknown): asserts value is CvDocument {
  if (!isPlainObject(value)) {
    throw new Error("Malformed document payload");
  }

  if (value.profile !== null && !isPlainObject(value.profile)) {
    throw new Error("Malformed document payload");
  }

  if (
    !Array.isArray(value.positions) ||
    !Array.isArray(value.projects) ||
    !Array.isArray(value.positionOrder) ||
    !Array.isArray(value.projectOrder)
  ) {
    throw new Error("Malformed document payload");
  }

  if (
    value.positions.some(
      (position) =>
        !isPlainObject(position) ||
        !hasOnlyKeys(position, positionKeys) ||
        !isEmploymentType(position.employmentType) ||
        typeof position.showInCv !== "boolean" ||
        (position.description !== undefined &&
          position.description !== null &&
          typeof position.description !== "string") ||
        (position.companyId !== undefined &&
          (typeof position.companyId !== "string" || position.companyId.length === 0)),
    )
  ) {
    throw new Error("Malformed document payload");
  }

  if (
    (value.educations !== undefined && !Array.isArray(value.educations)) ||
    (value.educationOrder !== undefined && !Array.isArray(value.educationOrder)) ||
    (value.certifications !== undefined && !Array.isArray(value.certifications)) ||
    (value.certificationOrder !== undefined && !Array.isArray(value.certificationOrder))
  ) {
    throw new Error("Malformed document payload");
  }

  if (
    value.educations?.some(
      (education) =>
        !isPlainObject(education) ||
        !hasOnlyKeys(education, educationKeys) ||
        typeof education.id !== "string" ||
        education.id.length === 0 ||
        typeof education.institution !== "string" ||
        education.institution.length === 0 ||
        typeof education.showInCv !== "boolean" ||
        (education.institutionId !== undefined &&
          (typeof education.institutionId !== "string" || education.institutionId.length === 0)),
    )
  ) {
    throw new Error("Malformed document payload");
  }

  if (
    value.certifications?.some(
      (certification) =>
        !isPlainObject(certification) ||
        !hasOnlyKeys(certification, certificationKeys) ||
        typeof certification.id !== "string" ||
        certification.id.length === 0 ||
        typeof certification.issuer !== "string" ||
        certification.issuer.length === 0 ||
        typeof certification.name !== "string" ||
        certification.name.length === 0 ||
        typeof certification.showInCv !== "boolean",
    ) ||
    value.projects.some(
      (project) =>
        !isPlainObject(project) ||
        !hasOnlyKeys(project, projectKeys) ||
        typeof project.id !== "string" ||
        project.id.length === 0 ||
        typeof project.title !== "string" ||
        project.title.length === 0 ||
        typeof project.showInCv !== "boolean",
    )
  ) {
    throw new Error("Malformed document payload");
  }
}

export function parseCvDocument(value: unknown): CvDocument {
  if (!isPlainObject(value)) {
    throw new Error("Malformed document payload");
  }

  const normalizeItems = (items: unknown) =>
    Array.isArray(items)
      ? items.map((item) =>
          isPlainObject(item) && item.showInCv === undefined ? { ...item, showInCv: true } : item,
        )
      : items;
  const normalized = {
    ...value,
    certifications: normalizeItems(value.certifications),
    educations: normalizeItems(value.educations),
    positions: normalizeItems(value.positions),
    projects: normalizeItems(value.projects),
  };
  assertDocument(normalized);
  return normalized;
}

function assertEnvelope(value: unknown): asserts value is EncryptedDocumentEnvelope {
  if (!isPlainObject(value)) {
    throw new Error("Malformed envelope");
  }

  assertNumber(value.version, DOCUMENT_ENVELOPE_VERSION, "Unsupported envelope version");
  assertString(value.algorithm, "Malformed envelope");
  assertString(value.ownerId, "Malformed envelope");
  assertNumber(value.schemaVersion, DOCUMENT_SCHEMA_VERSION, "Unsupported schema version");
  assertString(value.nonce, "Malformed envelope");
  assertString(value.ciphertext, "Malformed envelope");

  if (value.algorithm !== "AES-256-GCM") {
    throw new Error("Unsupported envelope algorithm");
  }
}

export async function createDocumentKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    {
      length: DOCUMENT_KEY_LENGTH,
      name: "AES-GCM",
    },
    true,
    ["encrypt", "decrypt"],
  );
}

export async function exportDocumentKey(key: CryptoKey): Promise<string> {
  return toBase64(new Uint8Array(await crypto.subtle.exportKey("raw", key)));
}

export function importDocumentKey(value: string, extractable = false): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    toOwnedArrayBuffer(fromBase64(value)),
    { length: DOCUMENT_KEY_LENGTH, name: "AES-GCM" },
    extractable,
    ["decrypt", "encrypt"],
  );
}

export async function encryptDocument(
  document: CvDocument,
  key: CryptoKey,
  ownerId: string,
): Promise<EncryptedDocumentEnvelope> {
  const nonce = crypto.getRandomValues(new Uint8Array(DOCUMENT_NONCE_LENGTH));
  const plaintext = encodeJson(parseCvDocument(normalizeDocument(document)));
  const additionalData = createAuthenticatedMetadata(ownerId);

  const ciphertext = await crypto.subtle.encrypt(
    {
      additionalData: toOwnedArrayBuffer(additionalData),
      iv: toOwnedArrayBuffer(nonce),
      name: "AES-GCM",
      tagLength: 128,
    },
    key,
    toOwnedArrayBuffer(plaintext),
  );

  return {
    algorithm: "AES-256-GCM",
    ciphertext: toBase64(new Uint8Array(ciphertext)),
    nonce: toBase64(nonce),
    ownerId,
    schemaVersion: DOCUMENT_SCHEMA_VERSION,
    version: DOCUMENT_ENVELOPE_VERSION,
  };
}

export async function decryptDocument(
  envelope: EncryptedDocumentEnvelope,
  key: CryptoKey,
  ownerId: string,
): Promise<CvDocument> {
  assertEnvelope(envelope);

  if (envelope.ownerId !== ownerId) {
    throw new Error("Envelope owner does not match the requested owner");
  }

  const plaintext = await crypto.subtle.decrypt(
    {
      additionalData: toOwnedArrayBuffer(createAuthenticatedMetadata(ownerId)),
      iv: toOwnedArrayBuffer(fromBase64(envelope.nonce)),
      name: "AES-GCM",
      tagLength: 128,
    },
    key,
    toOwnedArrayBuffer(fromBase64(envelope.ciphertext)),
  );

  return parseCvDocument(decodeJson<unknown>(plaintext));
}
