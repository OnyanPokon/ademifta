import api from "./client";
import type { Cart, CartKind, CartResponse, Order, OrderStatus, SettlementMethod } from "./cartOrders";

export interface AdminOrderFilter {
  status?: OrderStatus;
  kind?: CartKind;
  needsReview?: boolean;
  search?: string;
  buyerId?: string;
  productId?: string;
  serviceId?: string;
  hasComplaint?: boolean;
}

export interface AdvanceStatusPayload {
  status: OrderStatus;
  note?: string;
}

export interface SettlementPayload {
  amount: number;
  method: SettlementMethod;
  note?: string;
  handoverAt?: string;
  officerName?: string;
}

export async function getCart() { const res = await api.get<CartResponse>("/cart"); return res.data.cart; }
export async function addCartItem(data: { productId: string; variantId?: string | null; qty: number; replaceCart?: boolean }) { const res = await api.post<CartResponse>("/cart/items", data); return res.data.cart; }
export async function updateCartItem(id: string, qty: number) { const res = await api.patch<CartResponse>(`/cart/items/${id}`, { qty }); return res.data.cart; }
export async function removeCartItem(id: string) { const res = await api.delete<CartResponse>(`/cart/items/${id}`); return res.data.cart; }
export async function clearCart() { const res = await api.delete<CartResponse>("/cart"); return res.data.cart; }
export async function mergeCart(items: { productId: string; variantId?: string | null; qty: number }[], replaceCart?: boolean) { const res = await api.post<CartResponse>("/cart/merge", { items, replaceCart }); return res.data.cart; }
export async function switchCart(kind: CartKind) { const res = await api.post<CartResponse>("/cart/switch", { kind }); return res.data.cart; }
export async function checkoutProduct(addressId?: string) { const res = await api.post<{ order: Order }>("/orders/checkout", addressId ? { addressId } : {}); return res.data.order; }
export async function getMyOrders() { const res = await api.get<{ orders: Order[] }>("/orders/my"); return res.data.orders; }
export async function getMyOrder(id: string) { const res = await api.get<{ order: Order }>(`/orders/my/${id}`); return res.data.order; }
export async function expireOrderIfNeeded(id: string) { const res = await api.post<{ order: Order }>(`/orders/${id}/expire-if-needed`, {}); return res.data.order; }
export interface PaymentConfig { env: string; snapUrl: string; clientKey: string; }
export async function getPaymentConfig() { const res = await api.get<PaymentConfig>("/payments/config"); return res.data; }
export async function payOrder(id: string) { const res = await api.post<{ payment: { token: string; redirectUrl: string; providerOrderId: string } }>(`/orders/${id}/pay`, {}); return res.data.payment; }
export async function syncOrderPayment(id: string) { const res = await api.post<{ order: Order }>(`/orders/${id}/sync-payment`, {}); return res.data.order; }
export async function cancelOrder(id: string) { const res = await api.post<{ order: Order }>(`/orders/my/${id}/cancel`, {}); return res.data.order; }
export async function completeMyOrder(id: string) { const res = await api.post<{ order: Order }>(`/orders/my/${id}/complete`, {}); return res.data.order; }
export async function markOrdersDelivered(ids: string[], note?: string) { const res = await api.post<{ orders: Order[] }>("/orders/admin/bulk-delivered", { ids, note }); return res.data.orders; }

export async function getAdminOrders(filters: AdminOrderFilter = {}) {
  const params: Record<string, string> = {};
  if (filters.status) params.status = filters.status;
  if (filters.kind) params.kind = filters.kind;
  if (filters.needsReview !== undefined) params.needsReview = filters.needsReview ? "true" : "false";
  if (filters.search) params.search = filters.search;
  if (filters.buyerId) params.buyerId = filters.buyerId;
  if (filters.productId) params.productId = filters.productId;
  if (filters.serviceId) params.serviceId = filters.serviceId;
  if (filters.hasComplaint !== undefined) params.hasComplaint = filters.hasComplaint ? "true" : "false";
  const res = await api.get<{ orders: Order[] }>("/orders/admin", { params });
  return res.data.orders;
}
export async function getAdminOrder(id: string) { const res = await api.get<{ order: Order }>(`/orders/admin/${id}`); return res.data.order; }
export async function adminSyncOrderPayment(id: string) { const res = await api.post<{ order: Order }>(`/orders/${id}/admin/sync-payment`, {}); return res.data.order; }
export async function advanceOrderStatus(id: string, payload: AdvanceStatusPayload) { const res = await api.post<{ order: Order }>(`/orders/${id}/admin/status`, payload); return res.data.order; }
export async function recordSettlement(id: string, payload: SettlementPayload) { const res = await api.post<{ order: Order }>(`/orders/${id}/admin/settle`, payload); return res.data.order; }
export async function cancelPaidOrder(id: string, reason: string) { const res = await api.post<{ order: Order }>(`/orders/${id}/admin/cancel`, { reason }); return res.data.order; }
export async function markReviewHandled(id: string, resolution: string) { const res = await api.post<{ order: Order }>(`/orders/${id}/admin/review`, { resolution }); return res.data.order; }

export async function downloadOrderDocument(orderId: string, docId: string, fileName: string) {
  const res = await api.get(`/orders/${orderId}/documents/${docId}`, { responseType: "blob" });
  const ct = res.headers["content-type"];
  const blob = new Blob([res.data], { type: typeof ct === "string" ? ct : "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = fileName || "nota-pembayaran.pdf"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
