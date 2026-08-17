import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  mergeProfileImportIntoDocument,
  parseLinkedInResumeText,
  parseResumeFile,
  parseResumeText,
  parseWorkingCvPdfPages,
  ProfileImportError,
} from "./profile-import";

describe("resume text parsing", () => {
  it("recognizes Korean and English resume sections", () => {
    const draft = parseResumeText(`요약
제품을 만드는 엔지니어입니다.

경력
코쏘
소프트웨어 엔지니어
2024-05 - 현재
웹 제품 개발

Education
Example University
Bachelor of Science
2018-03 - 2022-02

Projects
working.cv
May 2025 - Present
CV builder`);

    expect(draft.profile?.bio).toBe("제품을 만드는 엔지니어입니다.");
    expect(draft.positions).toEqual([
      expect.objectContaining({
        company: "코쏘",
        employmentType: "full-time",
        endDate: null,
        role: "소프트웨어 엔지니어",
        startDate: "2024-05",
      }),
    ]);
    expect(draft.educations[0]).toMatchObject({
      endDate: "2022-02",
      institution: "Example University",
      startDate: "2018-03",
    });
    expect(draft.projects[0]).toMatchObject({ startDate: "2025-05", title: "working.cv" });
  });

  it("rejects text without recognizable sections", () => {
    expect(() => parseResumeText("plain unstructured text")).toThrow(
      new ProfileImportError("no_supported_data"),
    );
  });

  it("recognizes LinkedIn profile PDFs with sidebar and wrapped localized dates", () => {
    const draft = parseLinkedInResumeText({
      main: `Hak Lee
Frontend Engineer
대한민국 서울
경력
당근
Software Engineer, Frontend
2026년 5월 - Present (4개월)
대한민국 서울
Local Jobs
COCSO Inc.
Chief Technology Officer
2025년 5월 - 2026년 5월 (1년 1개월)
서울, 대한민국
Engineering
- Built a multi-role web platform using Next.js (users, pharma companies,
dealers, super admins)
- Developed cocso-ui, a design system with React components and platform-
based design tokens
학력
한국외국어대학교
Bachelor's degree, Computer Science and Language&AI · (2019년 3월 - 2027
년 2월)
Page 1 of 1`,
      sidebar: `연락처
hi@haklee.me
www.linkedin.com/in/hak-lee
(LinkedIn)
www.haklee.me (Personal)
www.working.cv/lee (Portfolio)
대표 보유기술
TypeScript`,
    });

    expect(draft.profile).toMatchObject({
      displayName: "Hak Lee",
      headline: "Frontend Engineer",
      links: [
        { label: "LinkedIn", url: "https://www.linkedin.com/in/hak-lee" },
        { label: "Portfolio", url: "https://www.working.cv/lee" },
      ],
      location: "대한민국 서울",
      website: "https://www.haklee.me",
    });
    expect(draft.positions).toEqual([
      expect.objectContaining({
        company: "당근",
        description: "Local Jobs",
        endDate: null,
        location: "대한민국 서울",
        role: "Software Engineer, Frontend",
        startDate: "2026-05",
      }),
      expect.objectContaining({
        company: "COCSO Inc.",
        description:
          "Engineering\n- Built a multi-role web platform using Next.js (users, pharma companies, dealers, super admins)\n- Developed cocso-ui, a design system with React components and platform-based design tokens",
        endDate: "2026-05",
        location: "서울, 대한민국",
        role: "Chief Technology Officer",
        startDate: "2025-05",
      }),
    ]);
    expect(draft.educations).toEqual([
      expect.objectContaining({
        degree: "Bachelor's degree",
        endDate: "2027-02",
        fieldOfStudy: "Computer Science and Language&AI",
        institution: "한국외국어대학교",
        startDate: "2019-03",
      }),
    ]);
  });

  it("recognizes working.cv exports and preserves bold description text as Markdown", () => {
    const item = (str: string, x: number, y: number, fontName = "regular", height = 9) => ({
      fontName,
      height,
      str,
      x,
      y,
    });
    const draft = parseWorkingCvPdfPages([
      {
        height: 842,
        items: [
          item("Hak", 98, 783, "bold", 20),
          item("소프트웨어 엔지니어", 98, 765),
          item("안녕하세요?", 45, 739),
          item("Seoul, South Korea", 45, 713),
          item("웹사이트", 45, 690),
          item("경력", 45, 648, "bold"),
          item("2026-05 – 현재", 45, 615),
          item("(4개월)", 45, 604),
          item("Seoul, South Korea", 45, 592),
          item("당근", 157, 612, "bold"),
          item("프론트엔드 엔지니어 · 인턴십", 157, 598),
          item("Local Jobs", 157, 578),
          item("2025-05 – 2026-05", 45, 548),
          item("(1년 1개월)", 45, 536),
          item("Seoul, South Korea", 45, 524),
          item("코쏘", 157, 545, "bold"),
          item("소프트웨어 엔지니어 · 정규직", 157, 530),
          item("Engineering", 157, 510, "bold"),
          item("•", 157, 490),
          item("Built a multi-role web platform using Next.js", 170, 490),
          item("(users, pharma companies, dealers, super admins)", 170, 476),
          item("학력·교육", 45, 391, "bold"),
          item("2019-03 – 현재", 45, 358),
          item("(7년 6개월)", 45, 347),
          item("용인, 대한민국", 45, 335),
          item("한국외국어대학교", 157, 355, "bold"),
          item("학사 · 컴퓨터 공학 및 언어 공학", 157, 340),
          item("프로젝트", 45, 297, "bold"),
          item("2026-08 – 현재", 45, 265),
          item("(1개월)", 45, 254),
          item("사이드 프로젝트", 45, 241),
          item("working.cv", 157, 262, "bold"),
        ],
        links: [
          { label: "웹사이트", url: "https://www.haklee.me/", y: 684 },
          { label: "working.cv", url: "https://www.working.cv/", y: 258 },
        ],
        width: 595,
      },
    ]);

    expect(draft.profile).toMatchObject({
      bio: "안녕하세요?",
      displayName: "Hak",
      headline: "소프트웨어 엔지니어",
      location: "Seoul, South Korea",
      website: "https://www.haklee.me/",
    });
    expect(draft.positions).toEqual([
      expect.objectContaining({
        company: "당근",
        description: "Local Jobs",
        employmentType: "internship",
        endDate: null,
        location: "Seoul, South Korea",
        role: "프론트엔드 엔지니어",
        startDate: "2026-05",
      }),
      expect.objectContaining({
        company: "코쏘",
        description:
          "**Engineering**\n- Built a multi-role web platform using Next.js (users, pharma companies, dealers, super admins)",
        employmentType: "full-time",
        endDate: "2026-05",
        role: "소프트웨어 엔지니어",
        startDate: "2025-05",
      }),
    ]);
    expect(draft.educations).toEqual([
      expect.objectContaining({
        degree: "학사",
        fieldOfStudy: "컴퓨터 공학 및 언어 공학",
        institution: "한국외국어대학교",
        location: "용인, 대한민국",
        startDate: "2019-03",
      }),
    ]);
    expect(draft.projects).toEqual([
      expect.objectContaining({
        kind: "사이드 프로젝트",
        startDate: "2026-08",
        title: "working.cv",
        url: "https://www.working.cv/",
      }),
    ]);
  });

  it("extracts structured text from a DOCX", async () => {
    const paragraphs = ["Experience", "Acme", "Engineer", "2024-01 - Present"]
      .map((value) => `<w:p><w:r><w:t>${value}</w:t></w:r></w:p>`)
      .join("");
    const archive = zipSync({
      "word/document.xml": strToU8(
        `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}</w:body></w:document>`,
      ),
    });

    const draft = await parseResumeFile(
      new File([archive], "resume.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }),
    );

    expect(draft.positions[0]).toMatchObject({ company: "Acme", role: "Engineer" });
  });
});

describe("profile import merge", () => {
  it("keeps existing profile values and appends unique imported items", () => {
    let nextId = 0;
    const result = mergeProfileImportIntoDocument(
      {
        positionOrder: [],
        positions: [],
        profile: { bio: "Existing" },
        projectOrder: ["existing"],
        projects: [
          {
            id: "existing",
            showInCv: true,
            title: "working.cv",
            url: "https://github.com/acme/working.cv",
          },
        ],
      },
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: { bio: "Imported" },
        projects: [
          {
            showInCv: true,
            title: "working.cv",
            url: "https://github.com/acme/working.cv",
          },
          {
            showInCv: true,
            title: "new-project",
            url: "https://github.com/acme/new-project",
          },
        ],
      },
      () => `imported-${++nextId}`,
    );

    expect(result.profile?.bio).toBe("Existing");
    expect(result.projects).toHaveLength(2);
    expect(result.projectOrder).toEqual(["existing", "imported-1"]);
  });

  it("fills empty profile fields and appends unique imported links", () => {
    const result = mergeProfileImportIntoDocument(
      {
        positionOrder: [],
        positions: [],
        profile: {
          displayName: "Existing name",
          links: [{ label: "Portfolio", url: "https://example.com" }],
        },
        projectOrder: [],
        projects: [],
      },
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: {
          displayName: "Imported name",
          headline: "Frontend Engineer",
          links: [
            { label: "Existing", url: "https://example.com" },
            { label: "LinkedIn", url: "https://linkedin.com/in/example" },
          ],
          location: "Seoul",
          website: "https://example.dev",
        },
        projects: [],
      },
      () => "unused",
    );

    expect(result.profile).toMatchObject({
      displayName: "Existing name",
      headline: "Frontend Engineer",
      links: [
        { label: "Portfolio", url: "https://example.com" },
        { label: "LinkedIn", url: "https://linkedin.com/in/example" },
      ],
      location: "Seoul",
      website: "https://example.dev",
    });
  });
});
