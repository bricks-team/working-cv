import { badgeClassNames, cn, Combobox } from "@working-cv/design-system";
import { CheckIcon, CloseIcon, PlusIcon, SelectorIcon } from "@working-cv/icon";
import { useMemo, useState, type KeyboardEvent } from "react";
import { m } from "~/paraglide/messages";

export interface TagPickerFieldProps {
  ariaLabel: string;
  candidates: readonly (string | TagPickerCandidate)[];
  onValueChange: (value: string[]) => void;
  placeholder: string;
  value: string[];
}

export interface TagPickerCandidate {
  readonly label: string;
  readonly value: string;
}

export function TagPickerField({
  ariaLabel,
  candidates,
  onValueChange,
  placeholder,
  value,
}: TagPickerFieldProps) {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const normalizedCandidates = useMemo(() => normalizeCandidates(candidates), [candidates]);
  const candidateLabels = useMemo(
    () => new Map(normalizedCandidates.map((candidate) => [candidate.value, candidate.label])),
    [normalizedCandidates],
  );
  const candidateValues = useMemo(
    () => normalizedCandidates.map((candidate) => candidate.value),
    [normalizedCandidates],
  );
  const candidateSet = useMemo(() => new Set(candidateValues), [candidateValues]);
  const availableCandidates = useMemo(
    () => candidateValues.filter((candidate) => !value.includes(candidate)),
    [candidateValues, value],
  );
  const normalizedDraft = draft.trim();
  const canCreate =
    normalizedDraft.length > 0 &&
    !candidateSet.has(normalizedDraft) &&
    !value.includes(normalizedDraft);
  const items = useMemo(
    () =>
      draft && !normalizedDraft
        ? []
        : canCreate
          ? [...availableCandidates, normalizedDraft]
          : availableCandidates,
    [availableCandidates, canCreate, draft, normalizedDraft],
  );

  function commitDraft() {
    if (!normalizedDraft || value.includes(normalizedDraft)) {
      setDraft("");
      return;
    }
    onValueChange([...value, normalizedDraft]);
    setDraft("");
    setOpen(false);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== ",") return;
    event.preventDefault();
    commitDraft();
  }

  return (
    <Combobox.Root
      autoHighlight
      filter={(item: string, query: string) =>
        (candidateLabels.get(item) ?? item)
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase())
      }
      inputValue={draft}
      items={items}
      modal={false}
      multiple
      onInputValueChange={setDraft}
      onOpenChange={setOpen}
      onValueChange={(nextValue: string[]) => {
        onValueChange(normalizeValues(nextValue));
        setDraft("");
        setOpen(false);
      }}
      open={open}
      value={value}
    >
      <Combobox.InputGroup
        className={cn(
          "flex min-h-control-height-medium w-full cursor-text items-center rounded-control border border-stroke-control bg-background-layer py-dimension-0-5 pr-dimension-1 pl-dimension-2 outline-none transition-[border-color,background-color,box-shadow] duration-fast ease-easing-standard motion-reduce:transition-none",
          "hover:border-stroke-strong focus-within:border-stroke-focus focus-within:ring-1 focus-within:ring-focus-ring-color",
          "data-[disabled]:cursor-not-allowed data-[disabled]:bg-background-disabled data-[invalid]:border-stroke-critical data-[invalid]:focus-within:border-stroke-critical data-[invalid]:focus-within:ring-stroke-critical",
        )}
        data-dashboard-tag-picker-control=""
      >
        <Combobox.Chips className="flex min-w-0 flex-1 flex-wrap items-center gap-dimension-1">
          <Combobox.Value>
            {(selectedValues: string[]) => (
              <>
                {selectedValues.map((tag) => (
                  <Combobox.Chip
                    aria-label={candidateLabels.get(tag) ?? tag}
                    className={cn(
                      badgeClassNames({ size: "large" }),
                      "group gap-dimension-1 pr-dimension-1 transition-colors duration-fast ease-easing-standard motion-reduce:transition-none",
                    )}
                    key={tag}
                  >
                    <span className="min-w-0 truncate">{candidateLabels.get(tag) ?? tag}</span>
                    <Combobox.ChipRemove
                      aria-label={`Remove ${candidateLabels.get(tag) ?? tag}`}
                      className="relative -mr-dimension-1 inline-flex size-dimension-5 shrink-0 cursor-pointer items-center justify-center rounded-control-small text-foreground-muted outline-none transition-[color,background-color] duration-fast ease-easing-standard before:absolute before:-inset-dimension-1 before:content-[''] hover:bg-background-transparent-hover hover:text-foreground-neutral focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none"
                    >
                      <CloseIcon size={12} />
                    </Combobox.ChipRemove>
                  </Combobox.Chip>
                ))}
                <Combobox.Input
                  aria-label={ariaLabel}
                  autoComplete="off"
                  className="h-dimension-7 min-w-8 flex-1 bg-transparent px-dimension-1 text-body leading-5 text-foreground-neutral outline-none placeholder:text-foreground-placeholder sm:text-body-small"
                  onKeyDownCapture={handleInputKeyDown}
                  placeholder={selectedValues.length > 0 ? "" : placeholder}
                  spellCheck={false}
                />
              </>
            )}
          </Combobox.Value>
        </Combobox.Chips>
        <Combobox.Trigger
          aria-label={m.tag_picker_open({ label: ariaLabel })}
          className="relative inline-flex size-dimension-7 shrink-0 cursor-pointer items-center justify-center rounded-control-small text-foreground-muted outline-none transition-[color,background-color] duration-fast ease-easing-standard before:absolute before:-inset-dimension-1 before:content-[''] hover:bg-background-transparent-hover hover:text-foreground-neutral focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none"
        >
          <SelectorIcon size={14} />
        </Combobox.Trigger>
      </Combobox.InputGroup>

      <Combobox.Portal>
        <Combobox.Positioner className="z-dropdown" sideOffset={8}>
          <Combobox.Popup className="z-dropdown box-border w-[var(--anchor-width)] max-h-[min(var(--available-height),20rem)] overflow-y-auto overscroll-contain rounded-overlay border border-stroke-neutral-weak bg-background-layer-elevated p-dimension-2 text-body-small font-normal text-foreground-neutral shadow-elevation-overlay outline-none transition-[scale,opacity] duration-fast ease-easing-standard data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Combobox.Empty className="px-dimension-3 py-dimension-2 text-caption text-foreground-muted">
              {m.tag_picker_empty()}
            </Combobox.Empty>
            <Combobox.List>
              {(item: string) => {
                const isCustom = item === normalizedDraft && canCreate;
                return (
                  <Combobox.Item
                    className="flex min-h-control-height-medium cursor-default items-center gap-dimension-2 rounded-item px-dimension-3 py-dimension-2 text-body-small font-normal outline-none transition-colors duration-fast ease-easing-standard data-[highlighted]:bg-background-transparent-pressed motion-reduce:transition-none"
                    key={item}
                    value={item}
                  >
                    {isCustom ? (
                      <span className="inline-flex size-component-icon-small shrink-0 items-center justify-center text-foreground-muted">
                        <PlusIcon size={14} />
                      </span>
                    ) : (
                      <Combobox.ItemIndicator className="inline-flex size-component-icon-small shrink-0 items-center justify-center text-foreground-neutral">
                        <CheckIcon size={14} />
                      </Combobox.ItemIndicator>
                    )}
                    <span className="min-w-0 truncate">
                      {isCustom
                        ? m.tag_picker_create({ value: item })
                        : (candidateLabels.get(item) ?? item)}
                    </span>
                  </Combobox.Item>
                );
              }}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}

function normalizeValues(values: string[]) {
  return [...new Set(values.map((item) => item.trim()).filter(Boolean))];
}

function normalizeCandidates(candidates: readonly (string | TagPickerCandidate)[]) {
  const uniqueCandidates = new Map<string, TagPickerCandidate>();
  for (const candidate of candidates) {
    const value = (typeof candidate === "string" ? candidate : candidate.value).trim();
    const label = (typeof candidate === "string" ? candidate : candidate.label).trim();
    if (value && label && !uniqueCandidates.has(value)) {
      uniqueCandidates.set(value, { label, value });
    }
  }
  return [...uniqueCandidates.values()];
}
