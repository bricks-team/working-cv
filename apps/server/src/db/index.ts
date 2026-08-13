import { drizzle } from "drizzle-orm/d1";
import { requireDbBinding } from "../env";
import {
  account,
  accountRecoveryKey,
  company,
  companyLogo,
  companyName,
  encryptedCvDocument,
  publicCv,
  school,
  schoolName,
  session,
  user,
  verification,
} from "./schema";

const schema = {
  account,
  accountRecoveryKey,
  company,
  companyLogo,
  companyName,
  encryptedCvDocument,
  publicCv,
  school,
  schoolName,
  session,
  user,
  verification,
};

export function getDb(binding: D1Database | undefined) {
  return drizzle(requireDbBinding(binding), { schema });
}

export type Database = ReturnType<typeof getDb>;
