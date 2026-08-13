import { Combobox } from "@working-cv/design-system";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCompanySearch, type CompanySearchResult } from "~/hooks/use-company-search";
import { m } from "~/paraglide/messages";

interface CompanyComboboxProps {
  readonly ariaDescribedBy?: string;
  readonly ariaLabel: string;
  readonly companyId?: string;
  readonly invalid?: boolean;
  readonly onChange: (name: string, companyId?: string) => void;
  readonly placeholder: string;
  readonly value: string;
}

export function CompanyCombobox({
  ariaDescribedBy,
  ariaLabel,
  companyId,
  invalid,
  onChange,
  placeholder,
  value,
}: CompanyComboboxProps) {
  const [open, setOpen] = useState(false);
  const selectedReference = useRef({ id: companyId, name: value });
  const { companies, isSearching } = useCompanySearch(value);
  const selectedCompany = useMemo<CompanySearchResult | null>(() => {
    const directoryCompany = companies.find((company) => company.id === companyId);
    if (directoryCompany) return directoryCompany;
    if (!value) return null;
    return {
      englishName: value,
      id: companyId ?? "",
      localName: value,
      logoUrl: null,
      name: value,
      websiteUrl: "",
    };
  }, [companies, companyId, value]);
  const canShowPopup = open && value.trim().length >= 2 && (isSearching || companies.length > 0);

  useEffect(() => {
    if (companyId) selectedReference.current = { id: companyId, name: value };
  }, [companyId, value]);

  return (
    <Combobox.Root
      autoHighlight
      filter={() => true}
      inputValue={value}
      itemToStringLabel={(company: CompanySearchResult) => company.name}
      itemToStringValue={(company: CompanySearchResult) => company.id}
      items={companies}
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
      onValueChange={(company: CompanySearchResult | null) => {
        if (!company) return;
        selectedReference.current = { id: company.id, name: company.name };
        onChange(company.name, company.id);
        setOpen(false);
      }}
      open={canShowPopup}
      required={false}
      value={selectedCompany}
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
        {isSearching ? m.position_form_company_searching() : null}
      </span>
      <Combobox.Portal>
        <Combobox.Positioner className="z-dropdown" sideOffset={8}>
          <Combobox.Popup className="box-border w-[var(--anchor-width)] max-h-[min(var(--available-height),20rem)] overflow-y-auto overscroll-contain">
            {isSearching ? (
              <p className="px-dimension-3 py-dimension-2 text-body-small text-text-tertiary">
                {m.position_form_company_searching()}
              </p>
            ) : (
              <>
                <Combobox.Empty className="px-dimension-3 py-dimension-2 text-body-small text-text-tertiary">
                  {m.position_form_company_search_empty()}
                </Combobox.Empty>
                <Combobox.List>
                  {(company: CompanySearchResult) => (
                    <Combobox.Item
                      className="flex min-h-control-height-medium cursor-default items-center gap-dimension-3 rounded-item px-dimension-3 py-dimension-2 outline-none transition-colors duration-fast ease-easing-standard data-[highlighted]:bg-background-transparent-pressed motion-reduce:transition-none"
                      key={company.id}
                      value={company}
                    >
                      {company.logoUrl ? (
                        <img
                          alt=""
                          className="size-dimension-6 shrink-0 object-contain"
                          height={24}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.hidden = true;
                          }}
                          src={company.logoUrl}
                          width={24}
                        />
                      ) : null}
                      <span className="min-w-0">
                        <span className="block truncate text-body-small text-text-primary">
                          {company.name}
                        </span>
                        {company.englishName !== company.name ? (
                          <span className="block truncate text-caption text-text-tertiary">
                            {company.englishName}
                          </span>
                        ) : null}
                      </span>
                    </Combobox.Item>
                  )}
                </Combobox.List>
              </>
            )}
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
