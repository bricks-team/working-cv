# Onboarding

## Target

Guide signed-in users to reserve a valid username before using their public CV.

## Context

- Route guard: [`apps/web/src/routes/onboarding.tsx`](../../apps/web/src/routes/onboarding.tsx).
- Getting-started route:
  [`apps/web/src/routes/onboarding/getting-started.tsx`](../../apps/web/src/routes/onboarding/getting-started.tsx).
- Username setup:
  [`apps/web/src/app/(protected)/onboarding/_components`](../../apps/web/src/app/%28protected%29/onboarding/_components).
- Validation: [`apps/web/src/lib/validations.ts`](../../apps/web/src/lib/validations.ts).

## Contract

- Signed-out visitors are redirected to `/login`.
- `/onboarding/` redirects to `/onboarding/getting-started`.
- Username input is normalized to lowercase and validated before persistence. It accepts 3 to 30
  lowercase letters, numbers, hyphens, or underscores and rejects reserved names.
- Signed-in users with a username are sent to `/dashboard`.

## Done

- A newly signed-in user can choose a valid username and continue to the app.
- Invalid, reserved, or duplicate usernames return actionable validation errors.

## Verification

- Run `yarn workspace @working-cv/web test -- src/lib/__tests__/validations.test.ts`.
- Manually test valid and invalid username submissions.
