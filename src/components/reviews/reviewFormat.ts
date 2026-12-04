import type { ReviewItemSnapshot } from "../../api/reviews";

export function reviewItemLabel(snapshot: ReviewItemSnapshot | undefined): string {
  if (!snapshot) return "Item pesanan";

  if (snapshot.serviceNameSnapshot) {
    const duration = snapshot.duration
      ? `${snapshot.duration} ${snapshot.durationMode ?? ""}`.trim()
      : null;
    return duration ? `${snapshot.serviceNameSnapshot} · ${duration}` : snapshot.serviceNameSnapshot;
  }

  if (snapshot.productNameSnapshot) {
    return snapshot.variantNameSnapshot
      ? `${snapshot.productNameSnapshot} (${snapshot.variantNameSnapshot})`
      : snapshot.productNameSnapshot;
  }

  return "Item pesanan";
}

export function reviewRatingLabel(ratingAverage: number | null, ratingCount: number): string {
  if (ratingCount === 0 || ratingAverage === null) return "Belum ada ulasan";
  const average = ratingAverage.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  return `${average} (${ratingCount} ulasan)`;
}
