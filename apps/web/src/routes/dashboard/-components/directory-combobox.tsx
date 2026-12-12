import { Combobox } from "@working-cv/design-system";
import { useMemo } from "react";
import { useCompanySearch } from "~/hooks/use-company-search";
import { useSchoolSearch } from "~/hooks/use-school-search";
import { m } from "~/paraglide/messages";

interface DirectoryItem {
  readonly id: string;
  readonly name: string;
  readonly englishName: string;
  readonly logoUrl?: string | null;
}

interface SearchComboboxProps {
  readonly ariaDescribedBy?: string;
  readonly ariaLabel: string;
  readonly invalid?: boolean;
  readonly onChange: (name: string, directoryId?: string) => void;
  readonly placeholder: string;
  readonly value: string;
}

interface DirectoryComboboxProps extends SearchComboboxProps {
  readonly directoryId?: string;
  readonly items: readonly DirectoryItem[];
  readonly isSearching: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly searchingLabel: string;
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
  onOpenChange,
  placeholder,
  value,
}: DirectoryComboboxProps) {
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
        onChange(nextValue, nextValue === value ? directoryId : undefined);
        if (reason === "input-change") onOpenChange(true);
      }}
      onOpenChange={onOpenChange}
      onValueChange={(item: DirectoryItem | null) => {
        if (!item) return;
        onChange(item.name, item.id);
        onOpenChange(false);
      }}
      open={isSearching || items.length > 0}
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

export function CompanyCombobox({
  companyId,
  ...props
}: SearchComboboxProps & { readonly companyId?: string }) {
  const search = useCompanySearch(props.value);
  return (
    <DirectoryCombobox
      {...props}
      {...search}
      directoryId={companyId}
      searchingLabel={m.position_form_company_searching()}
    />
  );
}

export function SchoolCombobox({
  institutionId,
  ...props
}: SearchComboboxProps & { readonly institutionId?: string }) {
  const search = useSchoolSearch(props.value);
  return (
    <DirectoryCombobox
      {...props}
      {...search}
      directoryId={institutionId}
      searchingLabel={m.education_form_institution_searching()}
    />
  );
}
