# Technical writing

Use the writing principles in [ASD-STE100 Issue 9](https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf) for technical text.
Preserve product translations, legal notices, technical names, source attribution, code, and URLs.

## Write

- Give each sentence one purpose. Use active voice. Name the actor if the reader cannot identify it.
- Put a condition before the action. Start the action with a command verb.
- Use one term for each concept. Define an unfamiliar technical term before use.
- Use complete sentences in prose. Number steps only when their order matters.
- Use tables for comparisons and maps.

## Own and remove

Keep each contract in one document. Link to that document instead of repeating its rules.
The [classification](../config/documentation.json) assigns owners and identifies exclusions.
Research notes own source interpretation. Specs own observable behavior and link to implementation.
GitHub owns work status, acceptance results, dependencies, and remaining delivery gaps.

Remove text that repeats code or another document. Remove accounts of completed work and text with no current reader.
Preserve security boundaries, recovery steps, compatibility constraints, source restrictions, and unresolved acceptance gaps.

## Comments

Use names and types instead of explanatory comments.
Put durable constraints in the document that owns the contract.
Keep required tooling directives, JavaScript type annotations in JSDoc, and license notices.
Do not edit generated notices or comments in applied migrations.

## Check

Run `bun run quality:writing` for repository text. For a publication draft, run `bun run quality:writing -- /tmp/body.md`.
For ambiguous sentences, check the appropriate limit: 20 words for instructions and 25 words for descriptions.
Review meaning, voice, and terminology by hand.

The checker does not verify facts or certify compliance with the STE dictionary.
