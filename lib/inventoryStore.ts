/**
 * inventoryStore.ts
 * localStorage-backed inventory manager for BuildBench Phase 3.
 * Key: "bb_inventory". SSR-safe (guards with typeof window check).
 */

export interface InventoryItem {
  componentId: string;
  quantity: number;
}

const STORAGE_KEY = "bb_inventory";

function isClient(): boolean {
  return typeof window !== "undefined";
}

/** Read the full inventory array from localStorage. Returns [] on SSR or missing key. */
export function getInventory(): InventoryItem[] {
  if (!isClient()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as InventoryItem[];
    return [];
  } catch {
    return [];
  }
}

/** Overwrite the entire inventory with the given array. */
export function setInventory(items: InventoryItem[]): void {
  if (!isClient()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // quota exceeded or private browsing — silently ignore
  }
}

/** Add a component to inventory or increment its quantity by qty (default 1). */
export function addToInventory(componentId: string, qty: number = 1): void {
  const inventory = getInventory();
  const existing = inventory.find((item) => item.componentId === componentId);
  if (existing) {
    existing.quantity += qty;
  } else {
    inventory.push({ componentId, quantity: qty });
  }
  setInventory(inventory);
}

/** Remove a component entry entirely from inventory. */
export function removeFromInventory(componentId: string): void {
  const inventory = getInventory().filter(
    (item) => item.componentId !== componentId
  );
  setInventory(inventory);
}

/** Set the quantity of a specific component. If qty <= 0, removes it. */
export function updateQuantity(componentId: string, qty: number): void {
  if (qty <= 0) {
    removeFromInventory(componentId);
    return;
  }
  const inventory = getInventory();
  const existing = inventory.find((item) => item.componentId === componentId);
  if (existing) {
    existing.quantity = qty;
  } else {
    inventory.push({ componentId, quantity: qty });
  }
  setInventory(inventory);
}

/** Clear all inventory items. */
export function clearInventory(): void {
  if (!isClient()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
