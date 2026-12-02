import { useState } from "react";

export function useCopyText(value: string) {
  const [result, setResult] = useState<{
    value: string;
    state: "copying" | "copied" | "failed";
  } | null>(null);
  const copying = result?.state === "copying";

  const copy = async () => {
    if (!value || copying) return;
    setResult({ value, state: "copying" });
    try {
      await navigator.clipboard.writeText(value);
      setResult({ value, state: "copied" });
    } catch {
      setResult({ value, state: "failed" });
    }
  };

  return {
    copy,
    copying,
    copied: result?.value === value && result.state === "copied",
    failed: result?.value === value && result.state === "failed",
  };
}
