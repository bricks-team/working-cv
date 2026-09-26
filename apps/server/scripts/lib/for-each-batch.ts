export async function forEachBatch<T>(items: readonly T[], visit: (item: T) => Promise<void>) {
  async function next(offset: number): Promise<void> {
    if (offset >= items.length) return;
    await Promise.all(items.slice(offset, offset + 16).map(visit));
    await next(offset + 16);
  }
  await next(0);
}
