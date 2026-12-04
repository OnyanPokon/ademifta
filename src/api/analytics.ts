import api from "./client";
import type { DurationMode } from "./service";
import type { OrderStatus } from "./cartOrders";

export type AnalyticsPreset = "all" | "today" | "7d" | "30d" | "this_month";
export type AnalyticsGranularity = "hari" | "minggu" | "bulan";
export type PaymentStatusFilter = "LUNAS" | "DP" | "MENUNGGU" | "BATAL" | "KEDALUWARSA";
export type AnalyticsTargetKind = "PRODUCT" | "SERVICE";

export interface AnalyticsFilter {
  preset?: AnalyticsPreset;
  from?: string;
  to?: string;
  groupBy?: AnalyticsGranularity;
  status?: OrderStatus[];
  paymentStatus?: PaymentStatusFilter;
  page?: number;
  pageSize?: number;
}

export interface AnalyticsPeriod {
  preset: AnalyticsPreset | "custom";
  from: string | null;
  to: string | null;
  groupBy: AnalyticsGranularity;
  timezone: string;
}

export interface AnalyticsPagination {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AnalyticsSummary {
  omzet: number;
  transactionCount: number;
  totalOrders: number;
  qty: number;
}

export interface TrendBucket {
  key: string;
  label: string;
  omzet: number;
  transactionCount: number;
  totalOrders: number;
  qty: number;
}

export interface TopItem {
  targetKind: AnalyticsTargetKind;
  targetId: string;
  name: string;
  qty: number;
  omzet: number;
  orderCount: number;
}

export interface StatusBucket {
  status: OrderStatus;
  label: string;
  count: number;
}

export interface ReviewSummary {
  ratingAverage: number | null;
  ratingCount: number;
  hiddenCount: number;
  distribution: { rating: number; count: number }[];
}

export interface AnalyticsReview {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string;
  hidden: boolean;
  adminReply: string | null;
  createdAt: string;
}

export interface AnalyticsTransactionItem {
  name: string;
  variant: string | null;
  qty: number;
  nominal: number;
}

export interface AnalyticsTransaction {
  id: string;
  orderId: string;
  invoiceNumber: string;
  createdAt: string;
  status: OrderStatus;
  statusLabel: string;
  paymentStatus: PaymentStatusFilter;
  kind: AnalyticsTargetKind;
  buyerName: string;
  buyerPhone: string;
  total: number;
  paidAmount: number;
  dpAmount: number;
  remainingAmount: number;
  reviewFlag: boolean;
  itemName: string;
  variantName: string | null;
  qty: number;
  duration: number | null;
  durationMode: DurationMode | null;
  startsAt: string | null;
  endsAt: string | null;
  unitCode: string | null;
  nominal: number;
  allocatedPaid: number;
  items: AnalyticsTransactionItem[];
}

export interface LeaderDashboard {
  period: AnalyticsPeriod;
  summary: AnalyticsSummary;
  trend: TrendBucket[];
  topItems: TopItem[];
  statusDistribution: StatusBucket[];
  transactions: AnalyticsTransaction[];
  pagination: AnalyticsPagination;
}

export interface ProductDashboard {
  item: {
    id: string;
    name: string;
    categoryName: string;
    status: string;
    hasVariants: boolean;
    unit: string;
    basePrice: number;
  };
  period: AnalyticsPeriod;
  summary: AnalyticsSummary & { penjualan: number; stokSaatIni: number };
  trend: TrendBucket[];
  transactions: AnalyticsTransaction[];
  pagination: AnalyticsPagination;
  stock: {
    current: number;
    onHand: number;
    reserved: number;
    variants: { id: string; name: string; price: number; stock: number; soldQty: number }[];
  };
  reviews: { summary: ReviewSummary; recent: AnalyticsReview[] };
}

export interface ServiceScheduleItem {
  id: string;
  invoiceNumber: string;
  buyerName: string;
  buyerPhone: string;
  startsAt: string | null;
  endsAt: string | null;
  duration: number | null;
  durationMode: DurationMode | null;
  unitCode: string | null;
  status: OrderStatus;
  statusLabel: string;
  paymentStatus: PaymentStatusFilter;
}

export interface ServiceDashboard {
  item: {
    id: string;
    name: string;
    categoryName: string;
    status: string;
    unitCount: number;
    dpEnabled: boolean;
    hourlyRate: number | null;
    dailyRate: number | null;
  };
  period: AnalyticsPeriod;
  summary: AnalyticsSummary & { bookingCount: number; durationJam: number; durationHari: number };
  trend: TrendBucket[];
  transactions: AnalyticsTransaction[];
  pagination: AnalyticsPagination;
  capacity: {
    unitCount: number;
    activeUnitCount: number;
    bookedUnitCount: number;
    units: { id: string; code: string; name: string; isActive: boolean; activeBookings: number }[];
  };
  schedule: ServiceScheduleItem[];
  reviews: { summary: ReviewSummary; recent: AnalyticsReview[] };
}

function paramsFromFilter(filter: AnalyticsFilter) {
  const params = new URLSearchParams();
  if (filter.preset) params.set("preset", filter.preset);
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  if (filter.groupBy) params.set("groupBy", filter.groupBy);
  if (filter.status?.length) params.set("status", filter.status.join(","));
  if (filter.paymentStatus) params.set("paymentStatus", filter.paymentStatus);
  params.set("page", String(filter.page ?? 1));
  params.set("pageSize", String(filter.pageSize ?? 20));
  return params.toString();
}

export async function getLeaderAnalytics(filter: AnalyticsFilter = {}) {
  const { data } = await api.get<LeaderDashboard>(`/analytics/leader?${paramsFromFilter(filter)}`);
  return data;
}

export async function getProductAnalytics(id: string, filter: AnalyticsFilter = {}) {
  const { data } = await api.get<ProductDashboard>(`/analytics/products/${id}?${paramsFromFilter(filter)}`);
  return data;
}

export async function getServiceAnalytics(id: string, filter: AnalyticsFilter = {}) {
  const { data } = await api.get<ServiceDashboard>(`/analytics/services/${id}?${paramsFromFilter(filter)}`);
  return data;
}
