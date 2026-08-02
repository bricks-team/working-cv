# Onboarding

## Target

Guide signed-in users to reserve a valid username before using their public CV.

## Context

- Onboarding page: `apps/web/src/app/(protected)/onboarding/page.tsx`.
- Username setup: `apps/web/src/app/(protected)/onboarding/_components`.
- Validation: `apps/web/src/lib/validations.ts`.
- Auth user field: `apps/web/src/lib/auth.ts`.

## Contract

- Username input must be normalized and validated before persistence.
- Reserved names must not be accepted.
- Users with a valid username should not be forced through onboarding again.

## Done

- A newly signed-in user can choose a valid username and continue to the app.
- Invalid, reserved, or duplicate usernames return actionable validation errors.

## Verification

- Run `yarn workspace @working-cv/web test -- src/lib/__tests__/validations.test.ts`.
- Manually test valid and invalid username submissions.
