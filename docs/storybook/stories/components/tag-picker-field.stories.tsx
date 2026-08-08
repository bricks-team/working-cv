/// <reference types="vite/client" />

import type { Meta, StoryObj } from "@storybook/react";
import { Box, VStack } from "@working-cv/design-system";
import { lazy, Suspense, useState, type ComponentType, type ReactNode } from "react";

const CANDIDATES = ["Research", "Writing", "Design", "Accessibility"];
const tagPickerFieldModules = import.meta.glob<{
  TagPickerField: ComponentType<TagPickerFieldProps>;
}>("../../../../apps/web/src/routes/dashboard/-components/tag-picker-field.tsx");
const loadTagPickerFieldModule =
  tagPickerFieldModules[
    "../../../../apps/web/src/routes/dashboard/-components/tag-picker-field.tsx"
  ];

interface TagPickerFieldProps {
  ariaLabel: string;
  candidates: string[];
  onValueChange: (value: string[]) => void;
  placeholder: string;
  value: string[];
}

const TagPickerField = lazyTagPickerField();

function lazyTagPickerField() {
  return lazy(async () => {
    if (!loadTagPickerFieldModule) {
      throw new Error("TagPickerField story module is unavailable.");
    }
    const tagPickerModule = await loadTagPickerFieldModule();
    return { default: tagPickerModule.TagPickerField };
  });
}

interface ControlledPickerProps {
  candidates?: string[];
  initialValue?: string[];
  label: string;
  placeholder?: string;
}

function ControlledPicker({
  candidates = CANDIDATES,
  initialValue = [],
  label,
  placeholder = "Add a tag",
}: ControlledPickerProps) {
  const [value, setValue] = useState(initialValue);

  return (
    <Suspense fallback={<Box className="text-text-tertiary text-sm">Loading TagPickerField…</Box>}>
      <TagPickerField
        ariaLabel={label}
        candidates={candidates}
        onValueChange={setValue}
        placeholder={placeholder}
        value={value}
      />
    </Suspense>
  );
}

function CatalogSection({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="rounded-container border border-border bg-surface p-4">
      <h2 className="mb-3 font-medium text-sm text-text-primary">{title}</h2>
      {children}
    </section>
  );
}

function TagPickerFieldCatalog({ reducedMotion = false }: { reducedMotion?: boolean }) {
  return (
    <VStack className="max-w-3xl" gap="x4">
      {reducedMotion ? (
        <style>
          {
            "*, *::before, *::after { animation-duration: 0.001ms !important; transition-duration: 0.001ms !important; }"
          }
        </style>
      ) : null}
      <CatalogSection title="Empty">
        <ControlledPicker candidates={[]} label="Empty tags" placeholder="Add a tag" />
      </CatalogSection>
      <CatalogSection title="Selected">
        <ControlledPicker initialValue={["Research", "Writing"]} label="Selected tags" />
      </CatalogSection>
      <CatalogSection title="Candidate list">
        <ControlledPicker label="Candidate tags" />
      </CatalogSection>
      <CatalogSection title="Custom entry">
        <ControlledPicker
          initialValue={["Stakeholder review"]}
          label="Custom tags"
          placeholder="Type a custom tag"
        />
      </CatalogSection>
    </VStack>
  );
}

const meta = { title: "Catalog/TagPickerField", component: TagPickerFieldCatalog } satisfies Meta<
  typeof TagPickerFieldCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
export const ReducedMotion: Story = { args: { reducedMotion: true } };
