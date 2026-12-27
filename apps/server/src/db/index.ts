import { drizzle } from "drizzle-orm/d1";
import { requireDbBinding } from "~/platform/env";
import {
  account,
  avatarObject,
  company,
  companyLogo,
  companyName,
  cvDocument,
  cvDocumentRevision,
  cvImage,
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
  sessionRelations,
  user,
  verification,
} from "./schema";

const schema = {
  account,
  avatarObject,
  company,
  companyLogo,
  companyName,
  cvDocument,
  cvDocumentRevision,
  cvImage,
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
  sessionRelations,
  user,
  verification,
};

export function getDb(binding: D1Database | undefined) {
  return drizzle(requireDbBinding(binding), { schema });
}

export type Database = ReturnType<typeof getDb>;
