export type Inventory = Readonly<Record<string, number>>;

export function addItem(inventory: Inventory, itemId: string): Inventory {
  return { ...inventory, [itemId]: (inventory[itemId] ?? 0) + 1 };
}

export function removeItem(inventory: Inventory, itemId: string): Inventory {
  const count = inventory[itemId];
  if (!count) return inventory;
  if (count === 1) {
    const { [itemId]: _, ...rest } = inventory;
    return rest;
  }
  return { ...inventory, [itemId]: count - 1 };
}

export function inventoryToList(
  inventory: Inventory,
  labels: Record<string, string>,
): string[] {
  return Object.entries(inventory).map(
    ([id, count]) => `${labels[id] ?? id}${count > 1 ? ` ×${count}` : ""}`,
  );
}
