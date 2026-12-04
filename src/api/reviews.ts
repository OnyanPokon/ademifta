import type { DurationMode } from "./service";

export type ReviewTargetKind = "PRODUCT" | "SERVICE";

export interface RatingSummary {
  ratingAverage: number | null;
  ratingCount: number;
}

export interface ReviewItemSnapshot {
  orderItemId?: string;
  targetKind?: ReviewTargetKind;
  productId?: string | null;
  productNameSnapshot?: string | null;
  variantId?: string | null;
  variantNameSnapshot?: string | null;
  unitSnapshot?: string | null;
  imageUrlSnapshot?: string | null;
  serviceId?: string | null;
  serviceNameSnapshot?: string | null;
  durationMode?: DurationMode | null;
  duration?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  unitCodeSnapshot?: string | null;
  unitNameSnapshot?: string | null;
  priceSnapshot?: number | null;
  lineTotal?: number;
  [key: string]: unknown;
}

export interface Review {
  id: string;
  targetKind: ReviewTargetKind;
  productId: string | null;
  serviceId: string | null;
  orderId: string;
  orderItemId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  hidden: boolean;
  adminReply: string | null;
  repliedAt: string | null;
  itemSnapshot: ReviewItemSnapshot;
  buyerName?: string;
  buyerPhone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicReviewListResult {
  reviews: Review[];
  summary: RatingSummary;
  total: number;
  page: number;
  pageSize: number;
}

export interface ReviewInput {
  rating: number;
  comment: string;
}

export interface CreateReviewInput extends ReviewInput {
  orderItemId: string;
}

export interface AdminReviewFilter {
  targetKind?: ReviewTargetKind;
  hidden?: boolean;
  q?: string;
}

export function isReviewableOrderStatus(status: string): boolean {
  return status !== "MENUNGGU_PEMBAYARAN" && status !== "MENUNGGU_PEMBAYARAN_DP" && status !== "DIBATALKAN" && status !== "KEDALUWARSA";
}
