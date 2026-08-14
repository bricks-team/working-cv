const maximumEntries = 50;

export function normalizeDirectorySearch(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
}

export class DirectorySearchCache<Result> {
  readonly #entries = new Map<string, readonly Result[]>();

  get(locale: string, search: string) {
    const key = `${locale}:${search}`;
    const result = this.#entries.get(key);
    if (!result) return undefined;
    this.#entries.delete(key);
    this.#entries.set(key, result);
    return result;
  }

  set(locale: string, search: string, result: readonly Result[]) {
    const key = `${locale}:${search}`;
    this.#entries.delete(key);
    this.#entries.set(key, result);
    const oldestKey = this.#entries.keys().next().value;
    if (this.#entries.size > maximumEntries && oldestKey) this.#entries.delete(oldestKey);
  }
}
