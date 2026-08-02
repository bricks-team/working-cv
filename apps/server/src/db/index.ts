import { drizzle } from "drizzle-orm/d1";
import { requireDbBinding } from "../env";
import {
  account,
  accountRecoveryKey,
  encryptedCvDocument,
  publicCv,
  session,
  user,
  usernameRedirect,
  verification,
} from "./schema";

const schema = {
  account,
  accountRecoveryKey,
  encryptedCvDocument,
  publicCv,
  session,
  user,
  usernameRedirect,
  verification,
};

export function getDb(binding: D1Database | undefined) {
  return drizzle(requireDbBinding(binding), { schema });
}

export type Database = ReturnType<typeof getDb>;
