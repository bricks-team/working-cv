import { getAuth, getActiveSession, isActiveUser } from "~/auth";
import { createCvDocumentCipher, type CvDocumentCipher } from "~/cv-document-crypto";
import { type Database, getDb } from "~/db";
import { cvDocumentKeyringFromEnv, parseServerEnv, type ServerBindings } from "~/env";

type Session = Awaited<ReturnType<Awaited<ReturnType<typeof getAuth>>["api"]["getSession"]>>;

export interface GraphQLContext {
  bindings: ServerBindings;
  db: Database;
  documentCipher: CvDocumentCipher;
  session: Session;
  userId: string | null;
}

export async function createContext(
  bindings: ServerBindings,
  headers: Headers,
): Promise<GraphQLContext> {
  const db = getDb(bindings.DB);
  const env = parseServerEnv(bindings);
  const session = headers.has("cookie") ? await getActiveSession(bindings, headers) : null;
  return {
    bindings,
    db,
    documentCipher: await createCvDocumentCipher(cvDocumentKeyringFromEnv(env)),
    session,
    userId: session?.user.id ?? null,
  };
}

export async function createAuthenticatedContext(
  bindings: ServerBindings,
  userId: string,
): Promise<GraphQLContext> {
  const env = parseServerEnv(bindings);
  return {
    bindings,
    db: getDb(bindings.DB),
    documentCipher: await createCvDocumentCipher(cvDocumentKeyringFromEnv(env)),
    session: null,
    userId: (await isActiveUser(bindings, userId)) ? userId : null,
  };
}
