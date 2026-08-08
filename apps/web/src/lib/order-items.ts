export function orderItems<T extends { id: string }>(items: T[], order: string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const ordered = order.flatMap((id) => {
    const item = byId.get(id);
    if (!item) {
      return [];
    }
    byId.delete(id);
    return [item];
  });
  return [...ordered, ...byId.values()];
}
