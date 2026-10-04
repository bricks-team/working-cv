import { render, screen } from "@testing-library/react";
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
  it("applies a custom theme across the complete CV surface without decoration", () => {
    const { container } = render(
      <CvView
        positions={[]}
        profile={{ displayName: "Ada" }}
        projects={[]}
        appearance={{ backgroundColor: "#101820" }}
        username="ada"
      />,
    );

    const surface = container.querySelector("[data-cv-theme]");
    expect(surface).toHaveAttribute("data-cv-theme", "#101820");
    expect(surface).toHaveStyle({ backgroundColor: "#101820" });
    expect(surface).toHaveStyle({ "--color-text-primary": "#FFFFFF" });
    expect(container.querySelector("[data-cv-appearance-decoration]")).not.toBeInTheDocument();
  });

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
  });

  it("keeps long profile content accessible", () => {
    render(
      <CvView
        positions={[]}
        profile={{
          address: "123 Main St, Seoul",
          displayName: "A very long display name that must remain within the profile column",
          headline: "A long professional headline that should wrap with balanced lines",
          bio: "A long profile biography that should keep balanced lines while remaining centered in the public profile header",
          links: [{ label: "A very long social profile label", url: "https://example.com/social" }],
          location: "A very long location name that must wrap inside the profile column",
          phone: "+82 10-1234-5678",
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
    ).toBeVisible();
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
    expect(document.querySelector("[data-public-cv-supporting-details]")).toBeInTheDocument();
    expect(
      screen.getByText("A very long location name that must wrap inside the profile column"),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "+82 10-1234-5678" })).toHaveAttribute(
      "href",
      "tel:+82 10-1234-5678",
    );
    expect(screen.getByText("123 Main St, Seoul")).toBeVisible();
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

  it("keeps external profile links accessible without loading third-party images", () => {
    render(
      <CvView
        positions={[]}
        profile={{
          website: "https://example.com",
          links: [{ label: "Portfolio", url: "https://portfolio.example/work" }],
        }}
        projects={[]}
        username="ada"
      />,
    );

    for (const link of screen.getAllByRole("link", { name: /opens in a new tab/ })) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(link.querySelector("img")).not.toBeInTheDocument();
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
    expect(
      screen.getByRole("link", { name: /Portfolio: portfolio\.example\/work/ }),
    ).toHaveAttribute("href", "https://portfolio.example/work");
  });

  it("shows resume metadata and makes project titles the link", () => {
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
    expect(screen.getByText("2024-01 – 2025-06")).toBeVisible();
    expect(screen.getByText("(1 yr 6 mos)")).toBeVisible();
    expect(screen.getByText("(1 yr 6 mos)").nextElementSibling).toHaveTextContent("Seoul");
    expect(document.querySelector("[data-public-cv-entry-mobile-metadata]")).toHaveTextContent(
      "2024-01 - 2025-06 (1 yr 6 mos)·Seoul",
    );
    expect(screen.getByRole("heading", { level: 3, name: "Acme" })).toBeVisible();
    expect(screen.getByText("Engineer · employmentTypeFullTime")).toBeVisible();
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
    expect(Number.parseFloat(bars[0]?.style.width ?? "")).toBeCloseTo((100 * 5) / 24);
    expect(bars[1]?.style.left).toBe("50%");
    expect(Number.parseFloat(bars[1]?.style.width ?? "")).toBeCloseTo(100 / 3);

    vi.useRealTimers();
  });

  it("meets at the start of the shared month without overlapping completed positions", () => {
    render(
      <ExperienceTimeline
        positions={[
          {
            id: "earlier",
            employmentType: "full-time",
            showInCv: true,
            company: "Earlier",
            role: "Designer",
            startDate: "2026-01",
            endDate: "2026-06",
          },
          {
            id: "later",
            employmentType: "full-time",
            showInCv: true,
            company: "Later",
            role: "Designer",
            startDate: "2026-06",
            endDate: "2026-12",
          },
          {
            id: "same-month",
            employmentType: "full-time",
            showInCv: true,
            company: "Brief",
            role: "Designer",
            startDate: "2026-06",
            endDate: "2026-06",
          },
        ]}
      />,
    );
    const bars = document.querySelectorAll<HTMLElement>("[data-experience-timeline-bar]");
    const earlierEnd =
      Number.parseFloat(bars[0]?.style.left ?? "") + Number.parseFloat(bars[0]?.style.width ?? "");
    expect(earlierEnd).toBeCloseTo((100 * 5) / 12);
    expect(earlierEnd).toBeCloseTo(Number.parseFloat(bars[1]?.style.left ?? ""));
    expect(bars[2]?.style.width).toBe("0%");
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
    expect(screen.getAllByText("2025-03").length).toBeGreaterThan(0);
    expect(screen.queryByText(/noExpiration/)).not.toBeInTheDocument();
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
});
