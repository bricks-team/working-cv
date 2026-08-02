const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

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
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return "";
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}

export function withUniqueKey(items: string[]): { key: string; value: string }[] {
  const usedKeys = new Set<string>();
  const counts = new Map<string, number>();
  return items.map((item) => {
    let n = (counts.get(item) ?? 0) + 1;
    let key = n > 1 ? `${item}-${n}` : item;
    while (usedKeys.has(key)) {
      n++;
      key = `${item}-${n}`;
    }
    counts.set(item, n);
    usedKeys.add(key);
    return { key, value: item };
  });
}
