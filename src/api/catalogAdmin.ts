import type { Product, ProductStatus } from "./catalog";
import type { ProductPayload } from "./catalogApi";
import type { DpType, Service, ServicePayload, ServiceStatus } from "./service";

export type AdminImageInput = {
  imageKey: string;
  imageUrl: string;
  isPrimary?: boolean;
};

export const STATUS_OPTIONS = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
  { value: "archived", label: "Arsip" },
] as const;

export const STATUS_META: Record<string, { label: string; color: string }> = {
  active: { label: "Aktif", color: "green" },
  inactive: { label: "Nonaktif", color: "default" },
  archived: { label: "Arsip", color: "orange" },
};

export const SORT_OPTIONS = [
  { value: "terbaru", label: "Terbaru" },
  { value: "terlaris", label: "Terlaris" },
  { value: "harga_terendah", label: "Harga terendah" },
  { value: "harga_tertinggi", label: "Harga tertinggi" },
] as const;

export const SLOT_OPTIONS = [15, 30, 45, 60, 90, 120].map((value) => ({
  value,
  label: `${value} menit`,
}));

export const DP_TYPE_OPTIONS: { value: DpType; label: string }[] = [
  { value: "percent", label: "Persentase (%)" },
  { value: "fixed", label: "Nominal tetap (Rp)" },
];

export function normalizeOptional(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function toAdminImages(images: AdminImageInput[]) {
  const primaryIndex = images.findIndex((image) => image.isPrimary);
  const resolvedPrimary = primaryIndex >= 0 ? primaryIndex : 0;
  return images.map((image, index) => ({
    imageKey: image.imageKey,
    imageUrl: image.imageUrl,
    isPrimary: index === resolvedPrimary,
  }));
}

export function statusLabel(status: ProductStatus | ServiceStatus | string) {
  return STATUS_META[status]?.label ?? status;
}

export function statusColor(status: ProductStatus | ServiceStatus | string) {
  return STATUS_META[status]?.color ?? "default";
}

export function productToPayload(
  product: Product,
  overrides: Partial<ProductPayload> = {},
): ProductPayload {
  return {
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    basePrice: product.basePrice,
    unit: product.unit,
    status: product.status,
    isFeatured: product.isFeatured,
    hasVariants: product.hasVariants,
    stock: product.stock,
    images: toAdminImages(product.images),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      price: variant.price,
      stock: variant.stock,
    })),
    ...overrides,
  };
}

export function serviceToPayload(
  service: Service,
  overrides: Partial<ServicePayload> = {},
): ServicePayload {
  return {
    name: service.name,
    description: service.description,
    categoryId: service.categoryId,
    requirementsText: service.requirementsText,
    requirementsChecklist: service.requirementsChecklist,
    status: service.status,
    isFeatured: service.isFeatured,
    images: toAdminImages(service.images),
    hourlyEnabled: service.hourlyEnabled,
    dailyEnabled: service.dailyEnabled,
    hourlyRate: service.hourlyRate ?? 0,
    dailyRate: service.dailyRate ?? 0,
    minHours: service.minHours ?? 0,
    minDays: service.minDays ?? 0,
    maxHours: service.maxHours,
    maxDays: service.maxDays,
    unitCount: service.unitCount,
    leadTimeHours: service.leadTimeHours,
    operatingHoursStart: service.operatingHoursStart,
    operatingHoursEnd: service.operatingHoursEnd,
    maxAdvanceDays: service.maxAdvanceDays,
    startSlotMinutes: service.startSlotMinutes,
    dpEnabled: service.dpEnabled,
    dpType: service.dpType,
    dpValue: service.dpValue,
    ...overrides,
  };
}
