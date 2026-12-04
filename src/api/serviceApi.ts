import api from "./client";
import type { Order } from "./cartOrders";
import type {
  BookingQuote,
  BookingRequest,
  DurationMode,
  Service,
  ServiceListResult,
  ServicePayload,
  ServiceQuote,
} from "./service";

export async function getServices(params: Record<string, any>) {
  const res = await api.get<ServiceListResult>("/services", { params });
  return res.data;
}

export async function getAdminServices(params: Record<string, any>) {
  const res = await api.get<ServiceListResult>("/services/admin", { params });
  return res.data;
}

export async function getService(id: string) {
  const res = await api.get<{ service: Service }>(`/services/${id}`);
  return res.data.service;
}

export async function getAdminService(id: string) {
  const res = await api.get<{ service: Service }>(`/services/${id}/admin`);
  return res.data.service;
}

export async function createService(data: ServicePayload) {
  const res = await api.post<{ service: Service }>("/services", data);
  return res.data.service;
}

export async function updateService(id: string, data: ServicePayload) {
  const res = await api.put<{ service: Service }>(`/services/${id}`, data);
  return res.data.service;
}

export async function quoteService(id: string, mode: DurationMode, duration: number) {
  const res = await api.post<{ quote: ServiceQuote }>(`/services/${id}/quote`, { mode, duration });
  return res.data.quote;
}

export async function quoteBooking(data: BookingRequest) {
  const res = await api.post<{ quote: BookingQuote }>("/bookings/quote", data);
  return res.data.quote;
}

export async function checkoutBooking(data: BookingRequest) {
  const res = await api.post<{ order: Order }>("/bookings/checkout", data);
  return res.data.order;
}
