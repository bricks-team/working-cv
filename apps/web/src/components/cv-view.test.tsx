// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CvView } from "./cv-view";
import { ExperienceTimeline } from "./experience-timeline";
import { setLocale } from "~/paraglide/runtime";

vi.mock("./cv-image-lightbox", () => ({
  CvImageLightbox: ({ title }: { title: string }) => <div aria-label={title} role="dialog" />,
}));

afterEach(() => setLocale("en", { reload: false }));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => {
        if (key === "cv_duration_months") {
          return ({ months }: { months: number }) => `${months} mos`;
        }
        if (key === "cv_duration_years") {
          return ({ years }: { years: number }) => `${years} yr`;
        }
        if (key === "cv_duration_years_months") {
          return ({ months, years }: { months: number; years: number }) =>
            `${years} yr ${months} mos`;
        }
        if (key === "cv_external_link_accessible_label") {
          return ({ label, url }: { label: string; url: string }) =>
            `${label}: ${url}, opens in a new tab`;
        }
        return () =>
          String(key)
            .replace(/^cv_/, "")
            .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      },
    },
  ),
}));

describe("CvView", () => {
  it("shows a public profile image without adding redundant alt text", () => {
    const { container } = render(
      <CvView
        avatarUrl="https://example.com/avatar.png"
        positions={[]}
        profile={{ displayName: "Ada" }}
        projects={[]}
        username="ada"
      />,
    );

    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.com/avatar.png");
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    expect(container.querySelector("img")?.parentElement).toHaveStyle({
      height: "var(--dimension-14)",
      width: "var(--dimension-14)",
    });
  });

  it("aligns the public profile and resume sections to one editorial column", () => {
    render(<CvView positions={[]} profile={null} projects={[]} username="ada" />);

    const profileHeading = screen.getByRole("heading", { name: "ada" });
    const profileHeader = profileHeading.closest("section");
    const view = profileHeader?.parentElement;

    expect(profileHeader).toHaveClass("w-full", "text-left");
    expect(profileHeader).toHaveStyle({ alignItems: "flex-start", flexDirection: "column" });
    expect(profileHeader).not.toHaveClass("max-w-[42rem]");
    expect(view).toHaveClass("mx-auto", "w-full", "max-w-4xl", "min-w-0");
    expect(view).toHaveAttribute("data-public-cv");
    expect(profileHeading.closest("[data-public-cv-identity]")).toHaveStyle({
      alignItems: "center",
    });
  });

  it("keeps long profile content inside the left-aligned column", () => {
    render(
      <CvView
        positions={[]}
        profile={{
          displayName: "A very long display name that must remain within the profile column",
          headline: "A long professional headline that should wrap with balanced lines",
          bio: "A long profile biography that should keep balanced lines while remaining centered in the public profile header",
          links: [{ label: "A very long social profile label", url: "https://example.com/social" }],
          location: "A very long location name that must wrap inside the profile column",
          website: "https://example.com/a-very-long-profile-path",
        }}
        projects={[]}
        username="ada"
      />,
    );

    const heading = screen.getByRole("heading", {
      level: 1,
      name: "A very long display name that must remain within the profile column",
    });
    expect(heading.closest("section")).toHaveAttribute("aria-labelledby", heading.id);
    expect(
      screen.getByRole("region", {
        name: "A very long display name that must remain within the profile column",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("A long professional headline that should wrap with balanced lines"),
    ).toHaveClass("w-full", "text-pretty");
    expect(
      screen
        .getByText(
          "A long profile biography that should keep balanced lines while remaining centered in the public profile header",
        )
        .closest("[data-resume-markdown]"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: "links" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /example\.com\/a-very-long-profile-path, opens/ }),
    ).toHaveAttribute("href", "https://example.com/a-very-long-profile-path");
    expect(screen.getAllByText("example.com")[0]).toBeVisible();
    const publicLink = screen.getByRole("link", {
      name: "A very long social profile label: example.com/social, opens in a new tab",
    });
    expect(publicLink).toHaveAttribute("href", "https://example.com/social");
    expect(publicLink.querySelector("[data-public-cv-link-label]")).toHaveTextContent(
      "example.com",
    );
    expect(publicLink.querySelector("[data-public-cv-external-icon]")).toHaveClass("shrink-0");
    expect(document.querySelector("[data-public-cv-supporting-details]")).toBeInTheDocument();
    expect(
      screen.getByText("A very long location name that must wrap inside the profile column"),
    ).toHaveClass("min-w-0", "max-w-full", "break-words");
  });

  it("integrates the website with supporting links without a redundant heading", () => {
    const { rerender } = render(
      <CvView
        positions={[]}
        profile={{ website: "https://example.com" }}
        projects={[]}
        username="ada"
      />,
    );

    expect(screen.queryByRole("heading", { level: 2, name: "links" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /example\.com, opens/ })).toHaveAttribute(
      "href",
      "https://example.com",
    );
    expect(document.querySelector("[data-public-cv-profile-metadata]")).not.toBeInTheDocument();
    expect(document.querySelector("[data-public-cv-supporting-details]")).toBeInTheDocument();

    rerender(
      <CvView positions={[]} profile={{ location: "Seoul" }} projects={[]} username="ada" />,
    );

    expect(document.querySelector("[data-public-cv-profile-metadata]")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: "links" })).not.toBeInTheDocument();
  });

  it("renders a favicon only after it loads and removes it when unavailable", () => {
    const { rerender } = render(
      <CvView
        positions={[]}
        profile={{ website: "https://example.com" }}
        projects={[]}
        username="ada"
      />,
    );

    const link = screen.getByRole("link", { name: /example\.com, opens/ });
    const loadingFavicon = link.querySelector("img");
    if (!loadingFavicon) throw new Error("Loading favicon is missing");
    expect(loadingFavicon).toHaveClass("hidden");

    fireEvent.load(loadingFavicon);
    expect(loadingFavicon).not.toHaveClass("hidden");

    rerender(
      <CvView
        positions={[]}
        profile={{ website: "https://unavailable.example" }}
        projects={[]}
        username="ada"
      />,
    );

    const unavailableLink = screen.getByRole("link", {
      name: /unavailable\.example, opens/,
    });
    const unavailableFavicon = unavailableLink.querySelector("img");
    if (!unavailableFavicon) throw new Error("Unavailable favicon is missing");
    fireEvent.error(unavailableFavicon);
    expect(unavailableLink.querySelector("img")).not.toBeInTheDocument();
  });

  it("keeps resume metadata in a stable column and makes project titles the link", () => {
    render(
      <CvView
        positions={[
          {
            company: "Acme",
            endDate: "2025-06",
            employmentType: "full-time",
            id: "position-1",
            location: "Seoul",
            role: "Engineer",
            showInCv: true,
            startDate: "2024-01",
          },
        ]}
        educations={[
          {
            degree: "Bachelor of Design",
            endDate: "2026-12",
            id: "education-1",
            institution: "Design University",
            location: "A longer education location",
            showInCv: true,
            startDate: "2022-03",
          },
        ]}
        profile={null}
        projects={[
          {
            id: "project-1",
            showInCv: true,
            startDate: "2025-01",
            title: "Public roadmap",
            url: "https://example.com/roadmap",
          },
        ]}
        username="ada"
      />,
    );

    const entries = document.querySelectorAll("[data-public-cv-entry]");
    expect(entries).toHaveLength(3);
    for (const entry of entries) {
      expect(entry).toHaveClass("sm:grid-cols-[11rem_minmax(0,1fr)]", "sm:gap-x-dimension-8");
    }
    expect(screen.getByText("2024-01 – 2025-06")).toHaveClass("tabular-nums");
    expect(screen.getByText("(1 yr 6 mos)")).toHaveClass("tabular-nums");
    expect(screen.getByText("(1 yr 6 mos)").nextElementSibling).toHaveTextContent("Seoul");
    expect(document.querySelector("[data-public-cv-entry-mobile-metadata]")).toHaveTextContent(
      "2024-01 - 2025-06 (1 yr 6 mos)·Seoul",
    );
    expect(screen.getByRole("heading", { level: 3, name: "Acme" })).toHaveClass(
      "text-text-primary",
    );
    expect(screen.getByText("Engineer · employmentTypeFullTime")).toHaveClass(
      "text-text-secondary",
    );
    expect(screen.getByRole("link", { name: "Public roadmap" })).toHaveAttribute(
      "href",
      "https://example.com/roadmap",
    );
    expect(screen.queryByText("link")).not.toBeInTheDocument();
  });

  it("renders public CV images from the public route and opens a larger preview", async () => {
    const user = userEvent.setup();
    render(
      <CvView
        positions={[
          {
            company: "Acme",
            employmentType: "full-time",
            id: "position-1",
            images: [
              {
                height: 900,
                id: "00000000-0000-4000-8000-000000000001",
                width: 1600,
              },
            ],
            role: "Engineer",
            showInCv: true,
            startDate: "2025-01",
          },
        ]}
        profile={null}
        projects={[]}
        username="ada"
      />,
    );

    const thumbnail = screen.getByRole("button", { name: "galleryOpen" });
    const image = thumbnail.querySelector("img");
    expect(image?.src).toContain("/cv-images/ada/00000000-0000-4000-8000-000000000001");
    expect(image).toHaveAttribute("loading", "lazy");

    await user.click(thumbnail);
    expect(await screen.findByRole("dialog", { name: "Acme" })).toBeInTheDocument();
  });

  it("uses wider inline padding for the empty certification state", () => {
    render(<CvView editable positions={[]} profile={null} projects={[]} username="ada" />);

    expect(screen.getByText("emptyCertifications").closest("div")).toHaveClass("px-dimension-6");
  });

  it("shows the optional experience timeline without replacing detailed entries", () => {
    render(
      <CvView
        positions={[
          {
            company: "Current studio",
            endDate: null,
            employmentType: "full-time",
            id: "position-current",
            role: "Lead",
            showInCv: true,
            startDate: "2024-03",
          },
          {
            company: "Earlier studio",
            endDate: "2024-02",
            employmentType: "full-time",
            id: "position-earlier",
            role: "Designer",
            showInCv: true,
            startDate: "2022-06",
          },
        ]}
        profile={{ showExperienceTimeline: true }}
        projects={[]}
        username="ada"
      />,
    );

    expect(screen.getByRole("figure", { name: "experienceTimeline" })).toBeInTheDocument();
    expect(screen.getByText("2022")).toBeVisible();
    expect(screen.getAllByText("Current studio")).toHaveLength(2);
    expect(screen.getByRole("heading", { level: 3, name: "Earlier studio" })).toBeVisible();
    expect(document.querySelectorAll("[data-public-cv-entry]")).toHaveLength(2);
  });

  it("places timeline year labels at their January boundaries", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(Date.UTC(2026, 7, 15)));

    render(
      <ExperienceTimeline
        positions={[
          {
            company: "Prior studio",
            endDate: "2025-06",
            employmentType: "full-time",
            id: "position-prior",
            role: "Engineer",
            showInCv: true,
            startDate: "2025-01",
          },
          {
            company: "Current studio",
            endDate: null,
            employmentType: "full-time",
            id: "position-current",
            role: "Lead",
            showInCv: true,
            startDate: "2026-01",
          },
        ]}
      />,
    );

    expect(screen.getByText("2025")).toHaveStyle({ left: "0%" });
    expect(screen.getByText("2026")).toHaveStyle({ left: "50%" });

    const bars = document.querySelectorAll<HTMLElement>("[data-experience-timeline-bar]");
    expect(bars[0]?.style.left).toBe("0%");
    expect(bars[0]?.style.width).toBe("25%");
    expect(bars[1]?.style.left).toBe("50%");
    expect(Number.parseFloat(bars[1]?.style.width ?? "")).toBeCloseTo(100 / 3);

    vi.useRealTimers();
  });

  it("keeps the experience timeline hidden by default", () => {
    render(
      <CvView
        positions={[
          {
            company: "Acme",
            employmentType: "full-time",
            id: "position-1",
            role: "Engineer",
            showInCv: true,
            startDate: "2024-01",
          },
        ]}
        profile={null}
        projects={[]}
        username="ada"
      />,
    );

    expect(screen.queryByRole("figure", { name: "experienceTimeline" })).not.toBeInTheDocument();
  });

  it("renders education and certification details in the shared entry layout", () => {
    render(
      <CvView
        certifications={[
          {
            credentialId: "CERT-42",
            id: "certification-1",
            issuer: "Learning Guild",
            name: "Service Design",
            showInCv: true,
            startDate: "2025-03",
            url: "https://example.com/credential",
          },
        ]}
        educations={[
          {
            degree: "Bachelor's",
            fieldOfStudy: "Industrial Design",
            id: "education-1",
            institution: "Design University",
            showInCv: true,
            startDate: "2020-03",
          },
        ]}
        positions={[]}
        profile={null}
        projects={[]}
        username="ada"
      />,
    );

    expect(screen.getByRole("heading", { name: "education" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "certifications" })).toBeInTheDocument();
    expect(screen.getByText("Bachelor's · Industrial Design")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Service Design" })).toHaveAttribute(
      "href",
      "https://example.com/credential",
    );
    expect(screen.getByText("credentialId")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-public-cv-entry]")).toHaveLength(2);
  });

  it("keeps profile heading relationships unique across multiple views", () => {
    render(
      <>
        <CvView positions={[]} profile={null} projects={[]} username="ada" />
        <CvView positions={[]} profile={null} projects={[]} username="grace" />
      </>,
    );

    const headings = screen.getAllByRole("heading");
    expect(headings).toHaveLength(2);
    const firstHeading = headings[0];
    const secondHeading = headings[1];
    expect(firstHeading).toBeDefined();
    expect(secondHeading).toBeDefined();
    expect(firstHeading?.id).not.toBe(secondHeading?.id);
    expect(firstHeading?.closest("section")).toHaveAttribute("aria-labelledby", firstHeading?.id);
    expect(secondHeading?.closest("section")).toHaveAttribute("aria-labelledby", secondHeading?.id);
  });
  it("renders skill groups as badges and offers an edit affordance when editable", async () => {
    const user = userEvent.setup();
    const onEditSection = vi.fn();

    render(
      <CvView
        editable
        onEditSection={onEditSection}
        positions={[]}
        profile={null}
        projects={[]}
        skillGroups={[
          { id: "languages", name: "Languages", showInCv: true, skills: ["TypeScript", "Go"] },
        ]}
        username="ada"
      />,
    );

    expect(screen.getByRole("heading", { name: "Languages" })).toBeInTheDocument();
    expect(screen.getByText("TypeScript")).toBeInTheDocument();
    expect(screen.getByText("Go")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "manageSkills" }));
    expect(onEditSection).toHaveBeenCalledWith("skills");
  });

  it("hides the skills section entirely for a read-only CV without skills", () => {
    render(<CvView positions={[]} profile={null} projects={[]} username="ada" />);

    expect(screen.queryByRole("heading", { name: "skills" })).not.toBeInTheDocument();
  });
});
