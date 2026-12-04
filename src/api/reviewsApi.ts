import api from "./client";
import type {
  AdminReviewFilter,
  CreateReviewInput,
  PublicReviewListResult,
  Review,
  ReviewInput,
  ReviewTargetKind,
} from "./reviews";

export async function getProductReviews(
  productId: string,
  params: { page?: number; pageSize?: number } = {},
): Promise<PublicReviewListResult> {
  const res = await api.get<PublicReviewListResult>(`/reviews/products/${productId}`, { params });
  return res.data;
}

export async function getServiceReviews(
  serviceId: string,
  params: { page?: number; pageSize?: number } = {},
): Promise<PublicReviewListResult> {
  const res = await api.get<PublicReviewListResult>(`/reviews/services/${serviceId}`, { params });
  return res.data;
}

export async function getMyReviews(orderId?: string): Promise<Review[]> {
  const res = await api.get<{ reviews: Review[] }>("/reviews/mine", {
    params: orderId ? { orderId } : {},
  });
  return res.data.reviews;
}

export async function getAdminReviews(filter: AdminReviewFilter = {}): Promise<Review[]> {
  const res = await api.get<{ reviews: Review[] }>("/reviews/admin", {
    params: {
      ...(filter.targetKind ? { targetKind: filter.targetKind } : {}),
      ...(filter.hidden === undefined ? {} : { hidden: String(filter.hidden) }),
      ...(filter.q?.trim() ? { q: filter.q.trim() } : {}),
    },
  });
  return res.data.reviews;
}

export async function createReview(input: CreateReviewInput): Promise<Review> {
  const res = await api.post<{ review: Review }>("/reviews", input);
  return res.data.review;
}

export async function updateReview(id: string, input: ReviewInput): Promise<Review> {
  const res = await api.put<{ review: Review }>(`/reviews/${id}`, input);
  return res.data.review;
}

export async function setReviewVisibility(id: string, hidden: boolean): Promise<Review> {
  const res = await api.patch<{ review: Review }>(`/reviews/${id}/visibility`, { hidden });
  return res.data.review;
}

export async function setReviewReply(id: string, adminReply: string | null): Promise<Review> {
  const res = await api.patch<{ review: Review }>(`/reviews/${id}/reply`, { adminReply });
  return res.data.review;
}

export function reviewTargetLabel(kind: ReviewTargetKind): string {
  return kind === "SERVICE" ? "Jasa" : "Produk";
}
