# Technical writing

Apply [ASD-STE100 Issue 9](https://asd-ste100.org/) writing principles to authored technical text.
Use English for technical documentation, specs, and necessary code comments.
Preserve product translations, legal notices, technical names, source attribution, code, and URLs.

## Write

- Give each sentence one purpose. Use active voice and name the actor when responsibility is unclear.
- Use at most 20 words for an instruction and 25 words for a description.
- Put the condition before the action. Use the imperative for instructions.
- Use one term for each concept. Define an unfamiliar technical term before use.
- Keep complete sentences. Use numbered steps for ordered actions.
- Use tables for comparisons and maps.

## Own and remove

Each contract has one topic owner. Entry points link to owners instead of repeating their rules.
The [classification](../config/documentation.json) assigns owners and identifies exclusions.
Research notes own source interpretation. Specs own observable behavior and link to implementation and tests.
GitHub owns work status, acceptance results, dependencies, and remaining delivery gaps.

Remove text that repeats code, repeats another owner, describes completed work, or has no current consumer.
Preserve security boundaries, recovery steps, compatibility constraints, source restrictions, and unresolved acceptance gaps.

## Comments

Prefer names, types, and small functions to explanatory comments.
Keep JSDoc only for constraints that code cannot express, such as security, ordering, compatibility, or resource lifetime.
Keep compiler directives, generated notices, and legal attribution.
Do not repeat TypeScript types or describe obvious return values.

## Check

Run `yarn quality:writing` for repository text and `yarn quality:writing -- /tmp/body.md` for a publication draft.
The checker reads Markdown syntax and JavaScript or TypeScript comment syntax.
It checks sentence length, selected complex phrases, duplicate paragraphs, English prose, document ownership, and local document links.
Numbered instructions have a 20-word limit. Other sentences have a 25-word limit.
Review unnumbered instructions against the 20-word limit manually.
Code, quoted sources, URLs, and approved exclusions retain their original contents.

Review meaning, active voice, terminology, and excluded formats manually.
The checker does not certify full STE dictionary compliance or factual accuracy.
Product strings and legal documents are outside this technical writing check.
CSS, GraphQL, shell, HTML, JSON, and YAML comments require manual review.
