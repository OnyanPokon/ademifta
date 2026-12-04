export type ServiceStatus = "active" | "inactive" | "archived";
export type DurationMode = "jam" | "hari";
export type DpType = "percent" | "fixed";

export type ServiceImage = {
  id: string;
  imageKey: string;
  imageUrl: string;
  sortOrder: number;
  isPrimary: boolean;
};

export type ServiceUnit = { id: string; code: string; name: string; isActive: boolean };

export type Service = {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  requirementsText: string;
  requirementsChecklist: string[];
  status: ServiceStatus;
  isFeatured: boolean;
  hourlyEnabled: boolean;
  dailyEnabled: boolean;
  hourlyRate: number | null;
  dailyRate: number | null;
  minHours: number | null;
  minDays: number | null;
  maxHours: number | null;
  maxDays: number | null;
  unitCount: number;
  leadTimeHours: number | null;
  operatingHoursStart: string | null;
  operatingHoursEnd: string | null;
  maxAdvanceDays: number | null;
  startSlotMinutes: number;
  dpEnabled: boolean;
  dpType: DpType | null;
  dpValue: number | null;
  soldQty: number;
  createdAt: string;
  updatedAt: string;
  images: ServiceImage[];
  units: ServiceUnit[];
  effectivePriceMin: number;
  effectivePriceMax: number;
  available: boolean;
  ratingAverage: number | null;
  ratingCount: number;
};

export type ServiceListResult = {
  items: Service[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type ServiceQuote = { total: number; dpAmount: number; remaining: number };

export type BookingRequest = {
  serviceId: string;
  mode: DurationMode;
  date: string;
  startTime: string;
  duration: number;
};

export type BookingQuote = {
  serviceId: string;
  name: string;
  mode: DurationMode;
  duration: number;
  date: string;
  startTime: string;
  startsAt: string;
  endsAt: string;
  rate: number;
  total: number;
  dpAmount: number;
  remaining: number;
  unit: { id: string; code: string; name: string };
  requirementsText: string;
  requirementsChecklist: string[];
  dpEnabled: boolean;
  dpType: DpType | null;
  dpValue: number | null;
};

export type ServicePayload = {
  name: string;
  description: string;
  categoryId: string;
  requirementsText: string;
  requirementsChecklist: string[];
  status: ServiceStatus;
  isFeatured: boolean;
  images: { imageKey: string; imageUrl: string; isPrimary?: boolean }[];
  hourlyEnabled: boolean;
  dailyEnabled: boolean;
  hourlyRate: number;
  dailyRate: number;
  minHours: number;
  minDays: number;
  maxHours: number | null;
  maxDays: number | null;
  unitCount: number;
  leadTimeHours: number | null;
  operatingHoursStart: string | null;
  operatingHoursEnd: string | null;
  maxAdvanceDays: number | null;
  startSlotMinutes: number;
  dpEnabled: boolean;
  dpType: DpType | null;
  dpValue: number | null;
};
