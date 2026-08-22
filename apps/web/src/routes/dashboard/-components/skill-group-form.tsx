import { useForm } from "@tanstack/react-form";
import { Box, Button, Checkbox, Dialog, Field, TextField, VStack } from "@working-cv/design-system";
import type { SkillGroupData } from "~/lib/types";
import { m } from "~/paraglide/messages";
import { TagPickerField } from "./tag-picker-field";

const MAX_SKILLS_PER_GROUP = 40;

interface SkillGroupFormProps {
  readonly inDialog?: boolean;
  readonly initial?: SkillGroupData;
  readonly mode?: "edit";
  readonly onCancel?: () => void;
  readonly onSave: (data: Omit<SkillGroupData, "id">) => Promise<boolean | void>;
  readonly suggestions?: readonly string[];
}

export function SkillGroupForm({
  inDialog = false,
  initial,
  mode,
  onCancel,
  onSave,
  suggestions = [],
}: SkillGroupFormProps) {
  const form = useForm({
    defaultValues: {
      name: initial?.name ?? "",
      showInCv: initial?.showInCv ?? true,
      skills: initial?.skills ?? [],
    },
    onSubmit: async ({ value }) => {
      const saved = await onSave({
        name: value.name.trim(),
        showInCv: value.showInCv,
        skills: value.skills,
      });
      if (!inDialog && !mode && saved !== false) form.reset();
    },
  });

  return (
    <Box
      aria-busy={form.state.isSubmitting || undefined}
      as="form"
      className={inDialog ? "flex min-h-0 flex-1 flex-col" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Dialog.Body className={inDialog ? undefined : "overflow-visible p-0"}>
        <VStack className={inDialog ? undefined : "p-dimension-5"} gap="x5">
          <form.Field
            name="name"
            validators={{
              onSubmit: ({ value }) =>
                !value.trim() ? m.skill_group_form_name_required() : undefined,
            }}
          >
            {(field) => (
              <Field.Root
                controlId="skill-group-name"
                invalid={field.state.meta.errors.length > 0}
                required
              >
                <Field.Label>{m.skill_group_form_name()}</Field.Label>
                <TextField
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.skill_group_form_name_placeholder()}
                  stretch
                  type="text"
                  value={field.state.value}
                />
                {field.state.meta.errors[0] ? (
                  <Field.Error>{field.state.meta.errors[0]}</Field.Error>
                ) : null}
              </Field.Root>
            )}
          </form.Field>

          <form.Field
            name="skills"
            validators={{
              onSubmit: ({ value }) =>
                value.length === 0 ? m.skill_group_form_skills_required() : undefined,
            }}
          >
            {(field) => (
              <Field.Root
                controlId="skill-group-skills"
                invalid={field.state.meta.errors.length > 0}
                required
              >
                <Field.Label>{m.skill_group_form_skills()}</Field.Label>
                <TagPickerField
                  ariaLabel={m.skill_group_form_skills()}
                  candidates={suggestions}
                  onValueChange={(value) =>
                    field.handleChange(value.slice(0, MAX_SKILLS_PER_GROUP))
                  }
                  placeholder={m.skill_group_form_skills_placeholder()}
                  value={field.state.value}
                />
                {field.state.meta.errors[0] ? (
                  <Field.Error>{field.state.meta.errors[0]}</Field.Error>
                ) : (
                  <Field.Description>{m.skill_group_form_skills_hint()}</Field.Description>
                )}
              </Field.Root>
            )}
          </form.Field>

          <form.Field name="showInCv">
            {(field) => (
              <Checkbox
                checked={field.state.value}
                id="skill-group-show-in-cv"
                label={m.item_visibility_show_in_cv()}
                onCheckedChange={field.handleChange}
              />
            )}
          </form.Field>
        </VStack>
      </Dialog.Body>
      <Dialog.Footer>
        {mode === "edit" && onCancel ? (
          <Button
            disabled={form.state.isSubmitting}
            onClick={onCancel}
            type="button"
            variant="ghost"
          >
            {m.skill_group_form_cancel()}
          </Button>
        ) : null}
        <Button loading={form.state.isSubmitting} type="submit">
          {mode === "edit" ? m.skill_group_form_update() : m.skill_group_form_add()}
        </Button>
      </Dialog.Footer>
    </Box>
  );
}
