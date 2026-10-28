import { useState } from "react";

export function useCopyText(value: string) {
  const [copying, setCopying] = useState(false);
  const [result, setResult] = useState<{ value: string; state: "copied" | "failed" } | null>(null);

  const copy = async () => {
    if (!value || copying) return;
    setCopying(true);
    setResult(null);
    try {
      await navigator.clipboard.writeText(value);
      setResult({ value, state: "copied" });
    } catch {
      setResult({ value, state: "failed" });
    } finally {
      setCopying(false);
    }
  };

  return {
    copy,
    copying,
    copied: result?.value === value && result.state === "copied",
    failed: result?.value === value && result.state === "failed",
  };
}
