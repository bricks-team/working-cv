import { Combobox } from "@working-cv/design-system";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSchoolSearch, type SchoolSearchResult } from "~/hooks/use-school-search";
import { m } from "~/paraglide/messages";

interface SchoolComboboxProps {
  readonly ariaDescribedBy?: string;
  readonly ariaLabel: string;
  readonly institutionId?: string;
  readonly invalid?: boolean;
  readonly onChange: (name: string, institutionId?: string) => void;
  readonly placeholder: string;
  readonly value: string;
}

export function SchoolCombobox({
  ariaDescribedBy,
  ariaLabel,
  institutionId,
  invalid,
  onChange,
  placeholder,
  value,
}: SchoolComboboxProps) {
  const [open, setOpen] = useState(false);
  const selectedReference = useRef({ id: institutionId, name: value });
  const { isSearching, schools } = useSchoolSearch(value);
  const selectedSchool = useMemo<SchoolSearchResult | null>(() => {
    const directorySchool = schools.find((school) => school.id === institutionId);
    if (directorySchool) return directorySchool;
    if (!value) return null;
    return {
      englishName: value,
      id: institutionId ?? "",
      localName: value,
      name: value,
      websiteUrl: "",
    };
  }, [institutionId, schools, value]);
  const canShowPopup = open && value.trim().length >= 2 && (isSearching || schools.length > 0);

  useEffect(() => {
    if (institutionId) selectedReference.current = { id: institutionId, name: value };
  }, [institutionId, value]);

  return (
    <Combobox.Root
      autoHighlight
      filter={() => true}
      inputValue={value}
      itemToStringLabel={(school: SchoolSearchResult) => school.name}
      itemToStringValue={(school: SchoolSearchResult) => school.id}
      items={schools}
      modal={false}
      onInputValueChange={(nextValue, { reason }) => {
        if (reason === "item-press") return;
        const selected = selectedReference.current;
        onChange(nextValue, selected.name === nextValue ? selected.id : undefined);
        if (selected.name !== nextValue) {
          selectedReference.current = { id: undefined, name: nextValue };
        }
        setOpen(true);
      }}
      onOpenChange={setOpen}
      onValueChange={(school: SchoolSearchResult | null) => {
        if (!school) return;
        selectedReference.current = { id: school.id, name: school.name };
        onChange(school.name, school.id);
        setOpen(false);
      }}
      open={canShowPopup}
      required={false}
      value={selectedSchool}
    >
      <Combobox.Input
        aria-busy={isSearching}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || undefined}
        aria-label={ariaLabel}
        aria-required="true"
        autoComplete="off"
        placeholder={placeholder}
        standalone
        spellCheck={false}
        stretch
      />
      <span aria-live="polite" className="sr-only">
        {isSearching ? m.education_form_institution_searching() : null}
      </span>
      <Combobox.Portal>
        <Combobox.Positioner className="z-dropdown" sideOffset={8}>
          <Combobox.Popup className="box-border w-[var(--anchor-width)] max-h-[min(var(--available-height),20rem)] overflow-y-auto overscroll-contain">
            {isSearching ? (
              <p className="px-dimension-3 py-dimension-2 text-body-small text-text-tertiary">
                {m.education_form_institution_searching()}
              </p>
            ) : (
              <Combobox.List>
                {(school: SchoolSearchResult) => (
                  <Combobox.Item
                    className="flex min-h-control-height-medium cursor-default items-center rounded-item px-dimension-3 py-dimension-2 outline-none transition-colors duration-fast ease-easing-standard data-[highlighted]:bg-background-transparent-pressed motion-reduce:transition-none"
                    key={school.id}
                    value={school}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-body-small text-text-primary">
                        {school.name}
                      </span>
                      {school.englishName !== school.name ? (
                        <span className="block truncate text-caption text-text-tertiary">
                          {school.englishName}
                        </span>
                      ) : null}
                    </span>
                  </Combobox.Item>
                )}
              </Combobox.List>
            )}
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
