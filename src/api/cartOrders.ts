export type CartKind = "PRODUCT" | "SERVICE";

export interface CartItem {
  id: string;
  productId: string;
  variantId: string | null;
  qty: number;
  name: string;
  variantName: string | null;
  unit: string;
  price: number;
  imageUrl: string | null;
  stock: number;
  available: boolean;
  subtotal: number;
}

export interface Cart {
  id: string;
  kind: CartKind;
  items: CartItem[];
  totalQty: number;
  subtotal: number;
}

export interface CartResponse { cart: Cart }

export type OrderStatus = "MENUNGGU_PEMBAYARAN" | "MENUNGGU_PEMBAYARAN_DP" | "DIBAYAR" | "DP_DIBAYAR_MENUNGGU_PELUNASAN_DAN_PENANDATANGANAN" | "DIANTAR" | "DIPROSES" | "DIJADWALKAN_DIPROSES" | "SIAP_DIAMBIL" | "SIAP_DIAMBIL_SERAH_TERIMA" | "SELESAI" | "LUNAS_SELESAI" | "DIBATALKAN" | "KEDALUWARSA";

export interface DeliveryAddressSnapshot {
  label?: string | null;
  recipientName?: string | null;
  phone?: string | null;
  addressLine?: string | null;
  rt?: string | null;
  rw?: string | null;
  kelurahan?: string | null;
  kecamatan?: string | null;
  kota?: string | null;
  provinsi?: string | null;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  mapUrl?: string | null;
  note?: string | null;
}

export interface OrderComplaintSummary {
  id: string;
  orderId: string;
  category: "BARANG_TIDAK_DITERIMA" | "BARANG_RUSAK" | "LAINNYA";
  description: string;
  status: "OPEN" | "RESOLVED";
  resolution: "SELESAIKAN" | "KIRIM_ULANG" | "BATALKAN_REFUND" | null;
  resolutionNote: string | null;
  evidence: Array<{
    imageKey: string;
    imageUrl: string;
    originalName: string | null;
    mimeType: string | null;
    size: number;
  }>;
  createdAt: string | null;
  resolvedAt: string | null;
}

export interface ServiceSnapshot {
  serviceId: string;
  name: string;
  mode: "jam" | "hari";
  duration: number;
  rate: number;
  code: string;
  unitName: string;
  startsAt: string;
  endsAt: string;
  requirementsText: string;
  requirementsChecklist: string[];
  imageUrl: string | null;
}

export interface OrderItem {
  id: string;
  productId: string | null;
  variantId: string | null;
  productNameSnapshot: string | null;
  variantNameSnapshot: string | null;
  unitSnapshot: string;
  priceSnapshot: number;
  qty: number;
  lineTotal: number;
  imageUrlSnapshot: string | null;
  serviceId: string | null;
  serviceNameSnapshot: string | null;
  durationMode: "jam" | "hari" | null;
  duration: number | null;
  startsAt: string | null;
  endsAt: string | null;
  unitCodeSnapshot: string | null;
  unitNameSnapshot: string | null;
  rateSnapshot: number | null;
  serviceSnapshot: ServiceSnapshot | null;
}

export interface OrderDocument {
  id: string;
  kind: "PAYMENT_RECEIPT";
  fileName: string;
  fileUrl: string;
  mimeType: string;
  generatedAt: string;
}

export interface OrderPayment {
  provider: string;
  status: string;
  providerOrderId: string;
  snapToken?: string | null;
  redirectUrl?: string | null;
  transactionId?: string | null;
  paymentType?: string | null;
}

export type OrderEventType = "DIBUAT" | "STATUS" | "PELUNASAN" | "PEMBATALAN_PASCA_BAYAR" | "PENINJAUAN_DITANGANI" | "PENGANTARAN_DITANDAI" | "PENYELESAIAN_PEMBELI" | "PENYELESAIAN_AUTO" | "KOMPLAIN_DIBUAT" | "KOMPLAIN_DISELESAIKAN";
export type OrderEventActor = "SYSTEM" | "GATEWAY" | "PEMBELI" | "ADMIN";
export type SettlementMethod = "TUNAI" | "TRANSFER_LAIN";

export interface OrderEvent {
  id: string;
  eventType: OrderEventType;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus | null;
  actorRole: OrderEventActor;
  actorId: string | null;
  note: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface OrderSettlement {
  id: string;
  amount: number;
  method: SettlementMethod;
  note: string | null;
  handoverAt: string;
  officerName: string | null;
  recordedBy: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  invoiceNumber: string;
  buyerId: string;
  kind: "PRODUCT" | "SERVICE";
  status: OrderStatus;
  statusLabel: string;
  allowedTransitions: OrderStatus[];
  cancellableByAdmin: boolean;
  subtotal: number;
  total: number;
  dpAmount: number;
  remainingAmount: number;
  paidAmount: number;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  paymentReviewFlag: boolean;
  paymentReviewNote?: string | null;
  paymentReviewHandled: boolean;
  paymentReviewResolution?: string | null;
  paymentReviewedAt?: string | null;
  paymentReviewedBy?: string | null;
  manualRefundFlag: boolean;
  cancellationReason?: string | null;
  canceledBy?: string | null;
  completedAt?: string | null;
  deliveredAt?: string | null;
  autoCompleteAt?: string | null;
  deliveredBy?: string | null;
  deliveryNote?: string | null;
  deliveryAddressSnapshot?: DeliveryAddressSnapshot | null;
  complaint?: OrderComplaintSummary | null;
  expiresAt: string | null;
  paidAt: string | null;
  canceledAt: string | null;
  expiredAt: string | null;
  pickupOfficeName: string;
  pickupOfficeAddress: string;
  pickupHours: string;
  buyerNameSnapshot: string;
  buyerPhoneSnapshot: string;
  buyerName?: string | null;
  buyerPhone?: string | null;
  createdAt: string;
  updatedAt?: string;
  items: OrderItem[];
  documents?: OrderDocument[];
  payment?: OrderPayment | null;
  events?: OrderEvent[];
  settlement?: OrderSettlement | null;
}
