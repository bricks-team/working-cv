import type { Locale } from "~/paraglide/runtime";

const SKILL_PRESET_PREFIX = "preset:";

const skillPresets = [
  { id: "project-management", en: "Project management", ko: "프로젝트 관리" },
  { id: "communication", en: "Communication", ko: "커뮤니케이션" },
  { id: "customer-service", en: "Customer service", ko: "고객 응대" },
  { id: "data-analysis", en: "Data analysis", ko: "데이터 분석" },
  { id: "content-creation", en: "Content creation", ko: "콘텐츠 제작" },
  { id: "digital-marketing", en: "Digital marketing", ko: "디지털 마케팅" },
  { id: "sales", en: "Sales", ko: "영업" },
  { id: "visual-design", en: "Visual design", ko: "시각 디자인" },
  { id: "ux-design", en: "UX design", ko: "UX 디자인" },
  { id: "research", en: "Research", ko: "리서치" },
  { id: "operations", en: "Operations", ko: "운영" },
  { id: "leadership", en: "Leadership", ko: "리더십" },
  { id: "problem-solving", en: "Problem solving", ko: "문제 해결" },
  { id: "public-speaking", en: "Public speaking", ko: "프레젠테이션" },
  { id: "microsoft-excel", en: "Microsoft Excel", ko: "Microsoft Excel" },
  { id: "financial-analysis", en: "Financial analysis", ko: "재무 분석" },
  { id: "accounting", en: "Accounting", ko: "회계" },
  { id: "recruiting", en: "Recruiting", ko: "채용" },
  { id: "human-resources", en: "Human resources", ko: "인사 관리" },
  { id: "teaching", en: "Teaching", ko: "교육" },
  { id: "writing", en: "Writing", ko: "글쓰기" },
  { id: "editing", en: "Editing", ko: "편집" },
  { id: "translation", en: "Translation", ko: "번역" },
  { id: "event-planning", en: "Event planning", ko: "행사 기획" },
  { id: "product-management", en: "Product management", ko: "제품 관리" },
  { id: "strategy", en: "Strategy", ko: "전략" },
  { id: "negotiation", en: "Negotiation", ko: "협상" },
  { id: "business-development", en: "Business development", ko: "사업 개발" },
  { id: "community-management", en: "Community management", ko: "커뮤니티 운영" },
  { id: "healthcare", en: "Healthcare", ko: "보건·의료" },
  { id: "counseling", en: "Counseling", ko: "상담" },
  { id: "photography", en: "Photography", ko: "사진" },
  { id: "video-production", en: "Video production", ko: "영상 제작" },
  { id: "social-media", en: "Social media", ko: "소셜 미디어" },
  { id: "logistics", en: "Logistics", ko: "물류" },
  { id: "quality-assurance", en: "Quality assurance", ko: "품질 관리" },
  { id: "software-development", en: "Software development", ko: "소프트웨어 개발" },
  { id: "javascript", en: "JavaScript", ko: "JavaScript" },
  { id: "sql", en: "SQL", ko: "SQL" },
  { id: "no-code-tools", en: "No-code tools", ko: "노코드 도구" },
] as const;

const skillPresetByValue = new Map(
  skillPresets.map((preset) => [`${SKILL_PRESET_PREFIX}${preset.id}`, preset]),
);

export function getSkillCandidates(locale: Locale) {
  return skillPresets.map((preset) => ({
    label: preset[locale],
    value: `${SKILL_PRESET_PREFIX}${preset.id}`,
  }));
}

export function getSkillLabel(value: string, locale: Locale) {
  return skillPresetByValue.get(value)?.[locale] ?? value;
}

export const projectTagCandidates = [
  "React",
  "TypeScript",
  "Open source",
  "Accessibility",
] as const;
