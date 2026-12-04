export type CategoryKind = "PRODUCT" | "SERVICE" | "BOTH";
export type Category = { id: string; name: string; kind: CategoryKind; createdAt: string; updatedAt: string };

export const CATEGORY_KIND_META: Record<CategoryKind, { label: string; color: string }> = {
  PRODUCT: { label: "Produk", color: "default" },
  SERVICE: { label: "Jasa", color: "blue" },
  BOTH: { label: "Produk & Jasa", color: "purple" },
};

export function isCategoryVisibleIn(kind: CategoryKind, tab: "produk" | "jasa") {
  return tab === "jasa" ? kind !== "PRODUCT" : kind !== "SERVICE";
}

export function catalogPathForTab(tab: "produk" | "jasa") {
  return tab === "jasa" ? "/jasa" : "/katalog";
}

export function catalogPathFromLocation(pathname: string) {
  return pathname.startsWith("/jasa") ? "/jasa" : "/katalog";
}
export type ProductStatus = "active" | "inactive" | "archived";
export type ProductImage = { id: string; imageKey: string; imageUrl: string; sortOrder: number; isPrimary: boolean };
export type ProductVariant = { id: string; name: string; price: number; stock: number; soldQty: number };
export type Product = {
  id: string; name: string; description: string; categoryId: string; categoryName: string;
  basePrice: number; unit: string; status: ProductStatus; isFeatured: boolean; hasVariants: boolean;
  stock: number; soldQty: number; createdAt: string; updatedAt: string;
  images: ProductImage[]; variants: ProductVariant[];
  effectivePriceMin: number; effectivePriceMax: number; totalStock: number; available: boolean;
  ratingAverage: number | null; ratingCount: number;
};
export type ProductListResult = { items: Product[]; total: number; page: number; pageSize: number; totalPages: number };
