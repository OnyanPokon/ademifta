export const GUEST_CART_KEY = "mb_guest_cart_v1";

export type GuestCartItem = { productId: string; variantId?: string | null; qty: number };

export function readGuestCart(): GuestCartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((i) => i && typeof i.productId === "string" && Number.isInteger(i.qty) && i.qty > 0)
      .map((i) => ({ productId: i.productId, variantId: i.variantId ?? null, qty: i.qty }));
  } catch { return []; }
}

export function writeGuestCart(items: GuestCartItem[]) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
}

export function clearGuestCart() {
  localStorage.removeItem(GUEST_CART_KEY);
}

export function addGuestCartItem(item: GuestCartItem) {
  const items = readGuestCart();
  const idx = items.findIndex((i) => i.productId === item.productId && (i.variantId ?? null) === (item.variantId ?? null));
  if (idx >= 0) items[idx].qty += item.qty;
  else items.push({ productId: item.productId, variantId: item.variantId ?? null, qty: item.qty });
  writeGuestCart(items);
  return items;
}
