export async function forEachBatch<T>(items: readonly T[], visit: (item: T) => Promise<void>) {
  async function next(offset: number): Promise<void> {
    if (offset >= items.length) return;
    const results = await Promise.allSettled(
      items.slice(offset, offset + 16).map((item) => visit(item)),
    );
    const failure = results.find((result) => result.status === "rejected");
    if (failure) throw failure.reason;
    await next(offset + 16);
  }
  await next(0);
}
