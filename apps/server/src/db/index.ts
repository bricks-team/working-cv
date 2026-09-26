import { drizzle } from "drizzle-orm/d1";
import { requireDbBinding } from "../env";
import {
  account,
  company,
  companyLogo,
  companyName,
  cvDocument,
  cvDocumentRevision,
  cvVariant,
  cvViewBreakdown,
  cvViewDaily,
  cvViewHourly,
  cvViewSalt,
  cvViewVisitor,
  cvViewVisitorHour,
  publicCv,
  school,
  schoolName,
  session,
  user,
  verification,
} from "./schema";

const schema = {
  account,
  company,
  companyLogo,
  companyName,
  cvDocument,
  cvDocumentRevision,
  cvVariant,
  cvViewBreakdown,
  cvViewDaily,
  cvViewHourly,
  cvViewSalt,
  cvViewVisitor,
  cvViewVisitorHour,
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
