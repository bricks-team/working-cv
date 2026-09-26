import { createEmptyCvDocument, parseCvDocument } from "@working-cv/cv-document";
import { encryptedCvDocumentKeyId } from "../../src/cv-document-crypto";
import { sqlString } from "./rotate-cv-documents";

export const contractMigrationTargets = [
  { table: "cv_document", identity: "user_id", revisionColumn: "revision", encrypted: true },
  {
    table: "cv_document_revision",
    identity: "json_array(user_id, revision)",
    revisionColumn: "revision",
    encrypted: true,
  },
  { table: "cv_variant", identity: "id", revisionColumn: null, encrypted: true },
  {
    table: "public_cv",
    identity: "user_id",
    revisionColumn: "document_revision",
    encrypted: false,
  },
] as const;
export type ContractMigrationTarget = (typeof contractMigrationTargets)[number];
export interface StoredContractDocument {
  id: string;
  userId: string;
  payload: string;
  version: number;
  revision: number | null;
}
export interface ContractMigrationPlan {
  table: ContractMigrationTarget["table"];
  document: StoredContractDocument;
  payload: string;
}
export interface ContractMigrationCipher {
  decrypt(payload: string, userId: string, version: number): Promise<string>;
  encrypt(payload: string, userId: string, version: number, keyId: string): Promise<string>;
}
export type NormalizationRule =
  | "missing-visibility"
  | "legacy-appearance"
  | "retired-profile-skills"
  | "retired-skill-groups"
  | "empty-date-or-url"
  | "empty-document";

const backgrounds: Readonly<Record<string, string>> = {
  white: "#FFFFFF",
  sand: "#FFF8ED",
  mist: "#F3F8FA",
  blush: "#FFF5F5",
  lavender: "#F8F5FF",
};
const decorations = new Set(["none", "dots", "frame"]);
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function normalizeStoredCvPayload(payload: string) {
  try {
    if (new TextEncoder().encode(payload).byteLength > 1_000_000) throw new Error("Invalid size");
    const value: unknown = JSON.parse(payload);
    if (!isRecord(value)) throw new Error("Invalid document");
    if (Object.keys(value).length === 0)
      return {
        payload: JSON.stringify(createEmptyCvDocument()),
        changed: true,
        rules: ["empty-document"] satisfies NormalizationRule[],
      };
    const rules = new Set<NormalizationRule>();
    const normalizeEmpty = (record: Record<string, unknown>, fields: readonly string[]) => {
      for (const field of fields) {
        if (record[field] !== "") continue;
        record[field] = null;
        rules.add("empty-date-or-url");
      }
    };
    if (Object.hasOwn(value, "skillGroups")) {
      const groups = value.skillGroups;
      if (
        !Array.isArray(groups) ||
        !groups.every(
          (group) =>
            isRecord(group) &&
            Object.keys(group).every((key) => ["id", "name", "showInCv", "skills"].includes(key)) &&
            typeof group.id === "string" &&
            group.id.length > 0 &&
            typeof group.name === "string" &&
            group.name.length > 0 &&
            (group.showInCv === undefined || typeof group.showInCv === "boolean") &&
            Array.isArray(group.skills) &&
            group.skills.length <= 40 &&
            group.skills.every(
              (skill) => typeof skill === "string" && skill.length > 0 && skill.length <= 64,
            ),
        )
      )
        throw new Error("Unsupported retired field");
      delete value.skillGroups;
      rules.add("retired-skill-groups");
    }
    if (Object.hasOwn(value, "skillGroupOrder")) {
      if (
        !Array.isArray(value.skillGroupOrder) ||
        !value.skillGroupOrder.every((id) => typeof id === "string" && id.length > 0)
      )
        throw new Error("Unsupported retired field");
      delete value.skillGroupOrder;
      rules.add("retired-skill-groups");
    }
    if (isRecord(value.profile)) {
      if (Object.hasOwn(value.profile, "skills")) {
        const skills = value.profile.skills;
        if (
          !(
            skills === null ||
            typeof skills === "string" ||
            (Array.isArray(skills) && skills.every((skill) => typeof skill === "string"))
          )
        )
          throw new Error("Unsupported retired field");
        delete value.profile.skills;
        rules.add("retired-profile-skills");
      }
      normalizeEmpty(value.profile, ["website"]);
    }
    for (const field of ["positions", "projects", "educations", "certifications"]) {
      const items = value[field];
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        if (!isRecord(item)) continue;
        if (!Object.hasOwn(item, "showInCv")) {
          item.showInCv = true;
          rules.add("missing-visibility");
        }
        normalizeEmpty(
          item,
          field === "projects" || field === "certifications"
            ? ["startDate", "endDate", "url"]
            : ["startDate", "endDate"],
        );
      }
    }
    const appearance = value.appearance;
    if (
      isRecord(appearance) &&
      Object.keys(appearance).length === 2 &&
      typeof appearance.background === "string" &&
      Object.hasOwn(backgrounds, appearance.background) &&
      typeof appearance.decoration === "string" &&
      decorations.has(appearance.decoration)
    ) {
      value.appearance = { backgroundColor: backgrounds[appearance.background] };
      rules.add("legacy-appearance");
    }
    const normalized = parseCvDocument(value);
    const serialized = rules.size ? JSON.stringify(normalized) : payload;
    if (new TextEncoder().encode(serialized).byteLength > 1_000_000)
      throw new Error("Invalid size");
    return { payload: serialized, changed: rules.size > 0, rules: [...rules] };
  } catch {
    throw new Error("Stored CV has an unsupported document contract");
  }
}

export interface ContractMigrationQuery {
  sql: string;
  params: Array<string | number | null>;
}

function literalQuery({ sql, params }: ContractMigrationQuery) {
  let index = 0;
  return sql.replace(/\?/g, () => {
    const value = params[index++];
    if (value === undefined) throw new Error("Invalid migration query parameters");
    return typeof value === "string" ? sqlString(value) : String(value);
  });
}

export function contractMigrationSelectQuery(
  target: ContractMigrationTarget,
  afterId: string,
  limit = 5,
): ContractMigrationQuery {
  return {
    sql: `SELECT ${target.identity} AS id, user_id AS userId, payload, version, ${target.revisionColumn ?? "NULL"} AS revision FROM ${target.table} WHERE ${target.identity} > ? ORDER BY ${target.identity} LIMIT ?;`,
    params: [afterId, limit],
  };
}

export function contractMigrationSelectSql(
  target: ContractMigrationTarget,
  afterId: string,
  limit = 5,
) {
  return literalQuery(contractMigrationSelectQuery(target, afterId, limit));
}

export function contractMigrationCompareAndSwapQuery(
  plan: ContractMigrationPlan,
): ContractMigrationQuery {
  const target = contractMigrationTargets.find(({ table }) => table === plan.table);
  const { document } = plan;
  if (
    !target ||
    document.version !== 1 ||
    (target.revisionColumn &&
      (!Number.isSafeInteger(document.revision) || (document.revision ?? -1) < 0))
  )
    throw new Error("Invalid document migration plan");
  const revision = target.revisionColumn ? ` AND ${target.revisionColumn} = ?` : "";
  return {
    sql: `UPDATE ${target.table} SET payload = ? WHERE ${target.identity} = ? AND user_id = ? AND version = ?${revision} AND payload = ? RETURNING ${target.identity} AS id;`,
    params: [
      plan.payload,
      document.id,
      document.userId,
      document.version,
      ...(target.revisionColumn ? [document.revision] : []),
      document.payload,
    ],
  };
}

export function contractMigrationCompareAndSwapSql(plan: ContractMigrationPlan) {
  return literalQuery(contractMigrationCompareAndSwapQuery(plan));
}

export interface ContractMigrationCounts {
  scanned: number;
  changed: number;
  unchanged: number;
  rules: Partial<Record<NormalizationRule, number>>;
}

export async function prepareStoredCvMigration({
  targets = contractMigrationTargets,
  list,
  stage,
  cipher,
}: {
  targets?: readonly ContractMigrationTarget[];
  list: (target: ContractMigrationTarget, afterId: string) => Promise<StoredContractDocument[]>;
  stage: (plan: ContractMigrationPlan) => Promise<void>;
  cipher?: ContractMigrationCipher;
}) {
  const counts: Partial<Record<ContractMigrationTarget["table"], ContractMigrationCounts>> = {};
  async function scan(target: ContractMigrationTarget, cursor = ""): Promise<void> {
    const documents = await list(target, cursor);
    if (!documents.length) return;
    const last = documents.at(-1);
    if (!last || last.id <= cursor) throw new Error("Document migration cursor did not advance");
    async function visit(index: number): Promise<void> {
      const document = documents[index];
      if (!document) return;
      try {
        if (
          document.version !== 1 ||
          (target.revisionColumn &&
            (!Number.isSafeInteger(document.revision) || (document.revision ?? -1) < 0))
        )
          throw new Error("Unsupported version");
        const keyId = target.encrypted ? encryptedCvDocumentKeyId(document.payload) : null;
        if (target.encrypted && (!cipher || !keyId))
          throw new Error("Encrypted document key is unavailable");
        const plaintext =
          target.encrypted && cipher
            ? await cipher.decrypt(document.payload, document.userId, document.version)
            : document.payload;
        const normalized = normalizeStoredCvPayload(plaintext);
        const counter = (counts[target.table] ??= {
          scanned: 0,
          changed: 0,
          unchanged: 0,
          rules: {},
        });
        counter.scanned += 1;
        counter[normalized.changed ? "changed" : "unchanged"] += 1;
        for (const rule of normalized.rules) counter.rules[rule] = (counter.rules[rule] ?? 0) + 1;
        if (normalized.changed) {
          const payload =
            target.encrypted && cipher && keyId
              ? await cipher.encrypt(normalized.payload, document.userId, document.version, keyId)
              : normalized.payload;
          if (target.encrypted && encryptedCvDocumentKeyId(payload) !== keyId)
            throw new Error("Encryption key changed");
          await stage({ table: target.table, document, payload });
        }
      } catch {
        throw new Error(
          `Stored CV validation failed in ${target.table}; no document identifiers or contents are logged`,
        );
      }
      return visit(index + 1);
    }
    await visit(0);
    return scan(target, last.id);
  }
  async function nextTarget(index: number): Promise<void> {
    const target = targets[index];
    if (!target) return;
    counts[target.table] = { scanned: 0, changed: 0, unchanged: 0, rules: {} };
    await scan(target);
    return nextTarget(index + 1);
  }
  await nextTarget(0);
  return counts;
}

export async function applyStoredCvMigration(
  plans: AsyncIterable<ContractMigrationPlan>,
  compareAndSwap: (plan: ContractMigrationPlan) => Promise<boolean>,
) {
  let applied = 0;
  const iterator = plans[Symbol.asyncIterator]();
  async function next(): Promise<void> {
    const result = await iterator.next();
    if (result.done) return;
    if (!(await compareAndSwap(result.value)))
      throw new Error(
        "Document migration conflict; newer writes were preserved. Revalidate before retrying",
      );
    applied += 1;
    return next();
  }
  try {
    await next();
  } finally {
    await iterator.return?.();
  }
  return applied;
}
