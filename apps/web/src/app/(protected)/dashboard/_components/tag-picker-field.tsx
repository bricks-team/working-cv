"use client";

import { Chip, cn, IconButton, Select, TextField } from "@working-cv/design-system";
import { PlusIcon, SelectorIcon } from "@working-cv/icon";
import { useId, useMemo, useState, type KeyboardEvent } from "react";

export interface TagPickerFieldProps {
  ariaLabel: string;
  candidates: string[];
  onValueChange: (value: string[]) => void;
  placeholder: string;
  value: string[];
}

export function TagPickerField({
  ariaLabel,
  candidates,
  onValueChange,
  placeholder,
  value,
}: TagPickerFieldProps) {
  const generatedId = useId();
  const customInputId = `${generatedId}-custom-input`;
  const [draft, setDraft] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState("");
  const selectedValues = useMemo(() => new Set(value), [value]);
  const renderTags = useMemo(() => {
    const occurrences = new Map<string, number>();
    return value.map((tag, index) => {
      const occurrence = occurrences.get(tag) ?? 0;
      occurrences.set(tag, occurrence + 1);
      return { index, key: `${tag}-${occurrence}`, tag };
    });
  }, [value]);
  const availableCandidates = useMemo(() => {
    const seen = new Set<string>();
    return candidates
      .map((candidate) => candidate.trim())
      .filter((candidate) => {
        if (!candidate || selectedValues.has(candidate) || seen.has(candidate)) return false;
        seen.add(candidate);
        return true;
      });
  }, [candidates, selectedValues]);

  function addValue(nextValue: string) {
    const normalizedValue = nextValue.trim();
    if (!normalizedValue || selectedValues.has(normalizedValue)) return;
    onValueChange([...value, normalizedValue]);
  }

  function commitDraft() {
    addValue(draft);
    setDraft("");
  }

  function handleDraftKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" && event.key !== ",") return;
    event.preventDefault();
    commitDraft();
  }

  return (
    <div className={cn("flex flex-col gap-dimension-2")}>
      <div className="flex flex-wrap gap-between-chips">
        {renderTags.map(({ index, key, tag }) => (
          <Chip.Button
            aria-label={`Remove ${tag}`}
            key={key}
            onClick={() => onValueChange(value.filter((_, tagIndex) => tagIndex !== index))}
            size="small"
          >
            <Chip.Label>{tag}</Chip.Label>
            <Chip.Suffix>×</Chip.Suffix>
          </Chip.Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-dimension-2">
        <Select.Root
          disabled={availableCandidates.length === 0 ? true : undefined}
          onValueChange={(candidate) => {
            if (typeof candidate !== "string") {
              setSelectedCandidate("");
              return;
            }
            addValue(candidate);
            setSelectedCandidate("");
          }}
          value={selectedCandidate}
        >
          <Select.Trigger aria-label={ariaLabel} className="min-w-40">
            <Select.Value placeholder={placeholder} />
            <Select.Icon>
              <SelectorIcon size={16} />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                {availableCandidates.map((candidate) => (
                  <Select.Item key={candidate} value={candidate}>
                    {candidate}
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <TextField
          aria-label={ariaLabel}
          className="min-w-[16px] flex-1"
          id={customInputId}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={handleDraftKeyDown}
          placeholder={placeholder}
          standalone
          value={draft}
        />
        <IconButton
          aria-label={`Add ${ariaLabel}`}
          icon={<PlusIcon />}
          onClick={commitDraft}
          size="small"
          type="button"
          variant="outline"
        />
      </div>
    </div>
  );
}
