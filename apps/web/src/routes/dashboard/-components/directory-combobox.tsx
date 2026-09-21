import { Combobox } from "@working-cv/design-system";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCompanySearch } from "~/hooks/use-company-search";
import { useSchoolSearch } from "~/hooks/use-school-search";
import { m } from "~/paraglide/messages";

interface DirectoryItem {
  readonly id: string;
  readonly name: string;
  readonly englishName: string;
  readonly logoUrl?: string | null;
}

interface DirectoryComboboxProps {
  readonly ariaDescribedBy?: string;
  readonly ariaLabel: string;
  readonly directoryId?: string;
  readonly invalid?: boolean;
  readonly items: readonly DirectoryItem[];
  readonly isSearching: boolean;
  readonly searchingLabel: string;
  readonly onChange: (name: string, directoryId?: string) => void;
  readonly placeholder: string;
  readonly value: string;
}

function DirectoryCombobox({
  ariaDescribedBy,
  ariaLabel,
  directoryId,
  invalid,
  items,
  isSearching,
  searchingLabel,
  onChange,
  placeholder,
  value,
}: DirectoryComboboxProps) {
  const [open, setOpen] = useState(false);
  const selectedReference = useRef({ id: directoryId, name: value });
  const selectedItem = useMemo<DirectoryItem | null>(() => {
    const directoryItem = items.find((item) => item.id === directoryId);
    if (directoryItem) return directoryItem;
    if (!value) return null;
    return {
      englishName: value,
      id: directoryId ?? "",
      logoUrl: null,
      name: value,
    };
  }, [items, directoryId, value]);
  const canShowPopup = open && value.trim().length >= 2 && (isSearching || items.length > 0);

  useEffect(() => {
    if (directoryId) selectedReference.current = { id: directoryId, name: value };
  }, [directoryId, value]);

  return (
    <Combobox.Root
      autoHighlight
      filter={() => true}
      inputValue={value}
      itemToStringLabel={(item: DirectoryItem) => item.name}
      itemToStringValue={(item: DirectoryItem) => item.id}
      items={items}
      modal={false}
      onInputValueChange={(nextValue, { reason }) => {
        if (reason === "item-press") return;
        const selected = selectedReference.current;
        onChange(nextValue, selected.name === nextValue ? selected.id : undefined);
        if (selected.name !== nextValue)
          selectedReference.current = { id: undefined, name: nextValue };
        setOpen(true);
      }}
      onOpenChange={setOpen}
      onValueChange={(item: DirectoryItem | null) => {
        if (!item) return;
        selectedReference.current = { id: item.id, name: item.name };
        onChange(item.name, item.id);
        setOpen(false);
      }}
      open={canShowPopup}
      required={false}
      value={selectedItem}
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
        {isSearching ? searchingLabel : null}
      </span>
      <Combobox.Portal>
        <Combobox.Positioner className="z-dropdown" sideOffset={8}>
          <Combobox.Popup className="box-border w-[var(--anchor-width)] max-h-[min(var(--available-height),20rem)] overflow-y-auto overscroll-contain">
            {isSearching ? (
              <p className="px-dimension-3 py-dimension-2 text-body-small text-text-tertiary">
                {searchingLabel}
              </p>
            ) : (
              <Combobox.List>
                {(item: DirectoryItem) => (
                  <Combobox.Item
                    className="flex min-h-control-height-medium cursor-default items-center gap-dimension-3 rounded-item px-dimension-3 py-dimension-2 outline-none transition-colors duration-fast ease-easing-standard data-[highlighted]:bg-background-transparent-pressed motion-reduce:transition-none"
                    key={item.id}
                    value={item}
                  >
                    {item.logoUrl ? (
                      <img
                        alt=""
                        className="size-dimension-6 shrink-0 object-contain"
                        height={24}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.hidden = true;
                        }}
                        src={item.logoUrl}
                        width={24}
                      />
                    ) : null}
                    <span className="min-w-0">
                      <span className="block truncate text-body-small text-text-primary">
                        {item.name}
                      </span>
                      {item.englishName !== item.name ? (
                        <span className="block truncate text-caption text-text-tertiary">
                          {item.englishName}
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

type SearchComboboxProps = Omit<
  DirectoryComboboxProps,
  "directoryId" | "items" | "isSearching" | "searchingLabel"
>;

export function CompanyCombobox({
  companyId,
  ...props
}: SearchComboboxProps & { readonly companyId?: string }) {
  const { companies, isSearching } = useCompanySearch(props.value);
  return (
    <DirectoryCombobox
      {...props}
      directoryId={companyId}
      items={companies}
      isSearching={isSearching}
      searchingLabel={m.position_form_company_searching()}
    />
  );
}

export function SchoolCombobox({
  institutionId,
  ...props
}: SearchComboboxProps & { readonly institutionId?: string }) {
  const { schools, isSearching } = useSchoolSearch(props.value);
  return (
    <DirectoryCombobox
      {...props}
      directoryId={institutionId}
      items={schools}
      isSearching={isSearching}
      searchingLabel={m.education_form_institution_searching()}
    />
  );
}
