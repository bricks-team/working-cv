# Profile Settings Design

## Goal

Move resume publication and username management into a dedicated profile settings page, simplify the profile editor, and align form typography with the requested 14–15px labels and approximately 12px descriptions.

## Scope

- Add a dashboard-only `settings` section addressable through the existing `section` search parameter.
- Route the user menu's Profile settings action to the new section.
- Render publication visibility and username controls only in the settings panel.
- Remove publication and username controls, including their separating border and spacing, from the profile editor.
- Update the shared design-system field label and description styles so all field consumers use the new scale.
- Keep existing encrypted-document mutations and username validation unchanged.

## Architecture

`DashboardSection` becomes the dashboard navigation state type (`profile`, `positions`, `projects`, `settings`), while `CvSection` remains limited to editable CV content. A focused `ProfileSettingsForm` owns publication and username interaction and receives the existing mutation callbacks. `ProfileForm` remains responsible only for encrypted profile-document fields. The dashboard route validates `settings`, and the edit panel selects the settings form without adding a visible navigation item.

## Interaction and states

- The settings page displays the current publication state and public URL, with the existing publication mutation and snackbar behavior.
- The username field keeps the existing save button, disabled/loading behavior, mutation error snackbar, and dashboard handle refresh.
- If a mutation returns `false`, local state remains unchanged.
- Settings controls are disabled when their corresponding callback is unavailable.

## Accessibility and visual requirements

- Settings and profile editor remain labeled sections with a visually hidden panel heading.
- Existing field/control associations and accessible switch names remain intact.
- `Field.Label` uses the 14px `text-body-small` token at medium weight.
- `Field.Description` and field errors use the 12px `text-caption` token.
- The profile editor starts directly with profile fields; no publication separator or top gap remains.

## Testing

- Add a settings panel test covering publication and username controls.
- Update profile-form tests to assert the controls are absent while profile fields and serialization remain intact.
- Update dashboard route/edit-panel tests for the `settings` section.
- Update design-system field tests for the label and description class contracts.
