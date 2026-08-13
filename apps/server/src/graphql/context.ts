import { getAuth } from "~/auth";
import { type Database, getDb } from "~/db";
import { parseServerEnv, type ServerBindings } from "~/env";

type Session = Awaited<ReturnType<Awaited<ReturnType<typeof getAuth>>["api"]["getSession"]>>;

export interface GraphQLContext {
  db: Database;
  session: Session;
  userId: string | null;
  accountRecoveryKek?: string;
  accountRecoveryKekNext?: string;
  recoveryRateLimit?: RateLimit;
  securityEvents?: AnalyticsEngineDataset;
}

export async function createContext(
  bindings: ServerBindings,
  headers: Headers,
): Promise<GraphQLContext> {
  const db = getDb(bindings.DB);
  const env = parseServerEnv(bindings);
  const session = headers.has("cookie")
    ? await (await getAuth(bindings)).api.getSession({ headers })
    : null;
  return {
    db,
    session,
    userId: session?.user.id ?? null,
    accountRecoveryKek: env.ACCOUNT_RECOVERY_KEK,
    accountRecoveryKekNext: env.ACCOUNT_RECOVERY_KEK_NEXT,
    recoveryRateLimit:
      bindings.DEV_AUTH_ENABLED === "true" ? undefined : bindings.RECOVERY_RATE_LIMIT,
    securityEvents: bindings.EVENTS,
  };
}
