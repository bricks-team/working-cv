# Public CV Layout Patterns

- Reviewed: 2026-08-08

### Sources

- [Read.cv public profile: Matthew Cahill](https://read.cv/cahill)
- [Read.cv public profile: Chris Lee](https://read.cv/cleer)
- [Read.cv profile screen archive](https://www.saasui.design/pattern/profile/read-cv)
- [Read.cv Profiles 2.0 launch](https://www.producthunt.com/products/cv?launch=read-cv)
- [Deployed working.cv profile](https://www.working.cv/haklee)
- [Harvard College Guide to Creating a Strong Resume](https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/)
- [University of Michigan resume experience example](https://careercenter.umich.edu/article/cv-resume)

### Adopt

- Keep the profile content on one calm editorial canvas with a consistent left edge instead of centering the identity block independently from the resume sections.
- Use a stable metadata column for dates, location, project type, and links, with the primary narrative in a wider content column.
- Keep section headings quiet and compact while giving roles, organizations, project names, and descriptions the strongest reading hierarchy.
- Prefer understated text links and compact skill labels over prominent controls so the public page reads as a document rather than an application screen.
- Collapse the metadata and content columns predictably on narrow viewports while preserving source order and readable line lengths.
- Lead each experience with the organization name, then present the role as supporting information; keep dates and locations in their stable metadata column.

### Do Not Adopt

- Do not copy Read.cv branding, navigation, profile imagery, source code, proprietary assets, or token names.
- Do not add social-network features, posts, reactions, teams, or editing controls to the public resume.
- Do not reproduce archived layouts pixel-for-pixel or depend on third-party screenshots at runtime.
- Do not introduce decorative cards, timelines, scroll animation, or dense dividers that compete with the resume content.

### Provenance

- Read.cv profile pages and archived screenshots are used only as evidence for information hierarchy, column relationships, restrained typography, and content-first presentation.
- The implementation is independently composed from repository-owned data, components, semantic tokens, responsive rules, and accessibility conventions.
- Read.cv is currently unavailable at its original deployment; search-indexed public profiles and archived screen captures were reviewed together to avoid inferring the design from a single secondary image.

### Local Evidence

- `apps/web/src/components/cv-view.tsx`
- `apps/web/src/components/__tests__/cv-view.test.tsx`
- `apps/web/e2e/critical-workflows.spec.ts`
