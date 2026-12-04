import type { Order, OrderEventActor, OrderEventType, OrderStatus } from "../../api/cartOrders";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  MENUNGGU_PEMBAYARAN: "Menunggu Pembayaran",
  MENUNGGU_PEMBAYARAN_DP: "Menunggu Pembayaran DP",
  DIBAYAR: "Sudah Dibayar",
  DP_DIBAYAR_MENUNGGU_PELUNASAN_DAN_PENANDATANGANAN: "DP Dibayar",
  DIANTAR: "Sedang Diantar",
  DIPROSES: "Diproses",
  DIJADWALKAN_DIPROSES: "Dijadwalkan/Diproses",
  SIAP_DIAMBIL: "Siap Diantar",
  SIAP_DIAMBIL_SERAH_TERIMA: "Siap Dilayani/Serah Terima",
  SELESAI: "Selesai",
  LUNAS_SELESAI: "Lunas & Selesai",
  DIBATALKAN: "Dibatalkan",
  KEDALUWARSA: "Kedaluwarsa",
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  MENUNGGU_PEMBAYARAN: "orange",
  MENUNGGU_PEMBAYARAN_DP: "orange",
  DIBAYAR: "blue",
  DP_DIBAYAR_MENUNGGU_PELUNASAN_DAN_PENANDATANGANAN: "gold",
  DIANTAR: "cyan",
  DIPROSES: "processing",
  DIJADWALKAN_DIPROSES: "processing",
  SIAP_DIAMBIL: "cyan",
  SIAP_DIAMBIL_SERAH_TERIMA: "cyan",
  SELESAI: "green",
  LUNAS_SELESAI: "green",
  DIBATALKAN: "red",
  KEDALUWARSA: "default",
};

export const ORDER_EVENT_LABELS: Record<OrderEventType, string> = {
  DIBUAT: "Pesanan dibuat",
  STATUS: "Perubahan status",
  PELUNASAN: "Pelunasan sisa dicatat",
  PEMBATALAN_PASCA_BAYAR: "Pembatalan pascabayar",
  PENINJAUAN_DITANGANI: "Peninjauan ditangani",
  PENGANTARAN_DITANDAI: "Pesanan ditandai sedang diantar",
  PENYELESAIAN_PEMBELI: "Pesanan diselesaikan pembeli",
  PENYELESAIAN_AUTO: "Pesanan diselesaikan otomatis",
  KOMPLAIN_DIBUAT: "Laporan pembeli dibuat",
  KOMPLAIN_DISELESAIKAN: "Laporan pembeli ditangani",
};

export const ORDER_ACTOR_LABELS: Record<OrderEventActor, string> = {
  SYSTEM: "Sistem",
  GATEWAY: "Gateway pembayaran",
  PEMBELI: "Pembeli",
  ADMIN: "Admin",
};

export function statusLabel(status: OrderStatus) {
  return ORDER_STATUS_LABELS[status] || status;
}

export function statusColor(status: OrderStatus) {
  return ORDER_STATUS_COLORS[status] || "default";
}

export function eventLabel(type: OrderEventType) {
  return ORDER_EVENT_LABELS[type] || type;
}

export function actorLabel(role: OrderEventActor) {
  return ORDER_ACTOR_LABELS[role] || role;
}

export function buyerStatusLabel(order: Order) {
  if (order.status === "MENUNGGU_PEMBAYARAN" || order.status === "MENUNGGU_PEMBAYARAN_DP") return "Menunggu Pembayaran";
  if (order.status === "DIBAYAR") return "Lunas";
  if (order.status === "DP_DIBAYAR_MENUNGGU_PELUNASAN_DAN_PENANDATANGANAN") return "DP Dibayar";
  if (order.kind === "SERVICE" && order.status === "SIAP_DIAMBIL") return "Siap Dilayani";
  if (order.kind === "SERVICE" && order.status === "SIAP_DIAMBIL_SERAH_TERIMA") {
    return order.dpAmount > 0 ? "Siap Dilayani & Pelunasan" : "Siap Dilayani";
  }
  return order.statusLabel || statusLabel(order.status);
}
