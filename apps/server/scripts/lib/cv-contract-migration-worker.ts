import { createCvDocumentCipher, type CvDocumentCipher } from "../../src/cv-document-crypto";
import type { ServerBindings } from "../../src/env";
import { readBoundedBody } from "../../src/request-body";
import {
  applyStoredCvMigration,
  contractMigrationCompareAndSwapQuery,
  contractMigrationSelectQuery,
  prepareStoredCvMigration,
  type ContractMigrationPlan,
  type ContractMigrationTarget,
  type StoredContractDocument,
} from "./migrate-cv-contract";

const ROUTE = "/__cv-contract-migration";
const MAX_PLAN_BYTES = 16 * 1024 * 1024;
class MigrationExpiredError extends Error {}

function response(value: Record<string, unknown>, status = 200) {
  return Response.json(value, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });
}

async function authorized(request: Request, authorizationDigest: string) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return false;
  const token = authorization.slice(7);
  if (!token || token.length > 512) return false;
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
  );
  let difference = 0;
  for (let index = 0; index < digest.length; index += 1) {
    difference |=
      (digest[index] ?? 0) ^
      Number.parseInt(authorizationDigest.slice(index * 2, index * 2 + 2), 16);
  }
  return difference === 0;
}

export function createMigrationWorker({
  authorizationDigest,
  expiresAt,
  now = Date.now,
}: {
  authorizationDigest: string;
  expiresAt: number;
  now?: () => number;
}) {
  if (
    !/^[a-f0-9]{64}$/.test(authorizationDigest) ||
    !Number.isSafeInteger(expiresAt) ||
    expiresAt <= 0
  )
    throw new Error("Invalid migration worker configuration");
  const assertNotExpired = () => {
    if (now() >= expiresAt) throw new MigrationExpiredError();
  };

  return {
    async fetch(request: Request, bindings: ServerBindings): Promise<Response> {
      if (
        request.method !== "POST" ||
        new URL(request.url).pathname !== ROUTE ||
        !(await authorized(request, authorizationDigest))
      )
        return response({ error: "Not found" }, 404);
      if (now() >= expiresAt) return response({ error: "Migration session expired" }, 410);
      let apply: boolean;
      try {
        const body: unknown = JSON.parse(await readBoundedBody(request, 128));
        if (
          !body ||
          typeof body !== "object" ||
          Array.isArray(body) ||
          Object.keys(body).length !== 1 ||
          !("apply" in body) ||
          typeof body.apply !== "boolean"
        )
          return response({ error: "Invalid migration request" }, 400);
        apply = body.apply;
      } catch {
        return response({ error: "Invalid migration request" }, 400);
      }

      try {
        assertNotExpired();
        const database = bindings.DB;
        if (!database) throw new Error("Database unavailable");
        const keys = Object.fromEntries(
          Array.from({ length: 8 }, (_, index) => {
            const value = bindings[`CV_DOCUMENT_KEY_V${index + 1}`];
            return [`v${index + 1}`, typeof value === "string" ? value : undefined];
          }),
        );
        const cipher = await createCvDocumentCipher({
          activeKeyId: bindings.CV_DOCUMENT_ACTIVE_KEY_ID ?? "",
          keys,
        });
        const encryptors = new Map<string, Promise<CvDocumentCipher>>();
        const migrationCipher = {
          decrypt: (payload: string, userId: string, version: number) =>
            cipher.decrypt(payload, userId, version),
          encrypt: async (payload: string, userId: string, version: number, keyId: string) => {
            let encryptor = encryptors.get(keyId);
            if (!encryptor) {
              encryptor = createCvDocumentCipher({ activeKeyId: keyId, keys });
              encryptors.set(keyId, encryptor);
            }
            return (await encryptor).encrypt(payload, userId, version);
          },
        };
        const list = async (target: ContractMigrationTarget, cursor: string) => {
          assertNotExpired();
          const query = contractMigrationSelectQuery(target, cursor);
          const result = await database
            .prepare(query.sql)
            .bind(...query.params)
            .all<StoredContractDocument>();
          if (!result.success) throw new Error("Database query failed");
          return result.results;
        };
        const staged: ContractMigrationPlan[] = [];
        let stagedBytes = 0;
        const counts = await prepareStoredCvMigration({
          list,
          cipher: migrationCipher,
          stage: async (plan) => {
            if (!apply) return;
            stagedBytes +=
              new TextEncoder().encode(plan.document.payload).byteLength +
              new TextEncoder().encode(plan.payload).byteLength;
            if (stagedBytes > MAX_PLAN_BYTES)
              throw new Error("Migration plan exceeds memory limit");
            staged.push(plan);
          },
        });
        assertNotExpired();
        if (!apply) return response({ status: "validated", mode: "dry-run", counts });
        async function* plans() {
          yield* staged;
        }
        const applied = await applyStoredCvMigration(plans(), async (plan) => {
          assertNotExpired();
          const query = contractMigrationCompareAndSwapQuery(plan);
          const result = await database
            .prepare(query.sql)
            .bind(...query.params)
            .all<{ id: string }>();
          if (!result.success) throw new Error("Database query failed");
          return result.results.length === 1;
        });
        staged.length = 0;
        const verified = await prepareStoredCvMigration({
          list,
          cipher: migrationCipher,
          stage: async () => {
            throw new Error("Migration verification failed");
          },
        });
        assertNotExpired();
        return response({ status: "applied", applied, counts: verified });
      } catch (error) {
        return error instanceof MigrationExpiredError || now() >= expiresAt
          ? response({ error: "Migration session expired" }, 410)
          : response({ error: "Migration failed" }, 500);
      }
    },
  };
}
