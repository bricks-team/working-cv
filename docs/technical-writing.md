# Technical writing

Use the writing principles in [ASD-STE100 Issue 9](https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf) for technical text.
Use English for technical documentation, specs, and necessary code comments.
Preserve product translations, legal notices, technical names, source attribution, code, and URLs.

## Write

- Give each sentence one purpose. Use active voice. Name the actor if the reader cannot identify it.
- Use at most 20 words per instruction and 25 words per descriptive sentence.
- Put a condition before the action. Start the action with a command verb.
- Use one term for each concept. Define an unfamiliar technical term before use.
- Use complete sentences in prose. Number steps only when their order matters.
- Use tables for comparisons and maps.

## Own and remove

Keep each contract in one document. Link to that document instead of repeating its rules.
The [classification](../config/documentation.json) assigns owners and identifies exclusions.
Research notes own source interpretation. Specs own observable behavior and link to implementation and tests.
GitHub owns work status, acceptance results, dependencies, and remaining delivery gaps.

Remove text that repeats code or another document. Remove accounts of completed work and text with no current reader.
Preserve security boundaries, recovery steps, compatibility constraints, source restrictions, and unresolved acceptance gaps.

## Comments

Prefer names, types, and small functions to explanatory comments.
Keep JSDoc only for constraints that code cannot express, such as security, ordering, compatibility, or resource lifetime.
Keep compiler directives, generated notices, and legal attribution.
Do not repeat TypeScript types or describe obvious return values.

## Check

Run `yarn quality:writing` for repository text. For a publication draft, run `yarn quality:writing -- /tmp/body.md`.
The checker reads Markdown syntax and JavaScript or TypeScript comment syntax.
It checks sentence length, selected complex phrases, duplicate paragraphs, English prose, document ownership, and local document links.
Numbered instructions have a 20-word limit. Other sentences have a 25-word limit.
For instructions outside numbered lists, check the 20-word limit by hand.
Code, quoted sources, URLs, and approved exclusions retain their original contents.

Check meaning, active voice, terminology, and excluded formats by hand.
The checker does not verify facts or certify compliance with the STE dictionary.
Product strings and legal documents are outside this technical writing check.
CSS, GraphQL, shell, HTML, JSON, and YAML comments require manual review.
