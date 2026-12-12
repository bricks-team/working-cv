import { isCvLinkProtocol } from "@working-cv/cv-document/link-protocol";

export function sanitizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) {
    return "";
  }

  if (trimmed.toLowerCase().startsWith("//")) {
    return "";
  }

  try {
    const parsed = new URL(trimmed);
    if (!isCvLinkProtocol(parsed.protocol)) {
      return "";
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}

export function withUniqueKey<T>(
  items: readonly T[],
  getBaseKey: (item: T) => string = String,
): { key: string; value: T }[] {
  const usedKeys = new Set<string>();
  const counts = new Map<string, number>();
  return items.map((item) => {
    const baseKey = getBaseKey(item);
    let n = (counts.get(baseKey) ?? 0) + 1;
    let key = n > 1 ? `${baseKey}-${n}` : baseKey;
    while (usedKeys.has(key)) {
      n++;
      key = `${baseKey}-${n}`;
    }
    counts.set(baseKey, n);
    usedKeys.add(key);
    return { key, value: item };
  });
}
