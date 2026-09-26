import type { EmploymentType } from "@working-cv/cv-document";
import { m } from "~/paraglide/messages";

export function formatEmploymentType(value: EmploymentType) {
  switch (value) {
    case "full-time":
      return m.employment_type_full_time();
    case "part-time":
      return m.employment_type_part_time();
    case "self-employed":
      return m.employment_type_self_employed();
    case "freelance":
      return m.employment_type_freelance();
    case "contract":
      return m.employment_type_contract();
    case "internship":
      return m.employment_type_internship();
    case "apprenticeship":
      return m.employment_type_apprenticeship();
    case "seasonal":
      return m.employment_type_seasonal();
  }
}
