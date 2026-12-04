import api from "./client";
import type { OrderStatus } from "./cartOrders";

export type ComplaintCategory = "BARANG_TIDAK_DITERIMA" | "BARANG_RUSAK" | "LAINNYA";
export type ComplaintStatus = "OPEN" | "RESOLVED";
export type ComplaintResolution = "SELESAIKAN" | "KIRIM_ULANG" | "BATALKAN_REFUND";

export interface ComplaintEvidence {
  imageKey: string;
  imageUrl: string;
  originalName: string | null;
  mimeType: string | null;
  size: number;
}

export interface Complaint {
  id: string;
  orderId: string;
  buyerId: string;
  category: ComplaintCategory;
  description: string;
  status: ComplaintStatus;
  resolution: ComplaintResolution | null;
  resolutionNote: string | null;
  evidence: ComplaintEvidence[];
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  resolvedAt: string | null;
  invoiceNumber?: string;
  orderStatus?: OrderStatus;
  buyerName?: string;
  buyerPhone?: string;
}

export interface ComplaintFilter {
  status?: ComplaintStatus;
  orderId?: string;
  buyerId?: string;
  search?: string;
}

export interface ComplaintEvidenceInput {
  imageKey: string;
  imageUrl?: string;
  originalName?: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  size: number;
}

export interface CreateComplaintInput {
  category: ComplaintCategory;
  description: string;
  evidence: ComplaintEvidenceInput[];
}

export interface ResolveComplaintInput {
  resolution: ComplaintResolution;
  note: string;
}

export interface StoredFile {
  key: string;
  url: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export async function uploadComplaintEvidence(file: File) {
  const body = new FormData();
  body.append("file", file);
  const res = await api.post<{ file: StoredFile }>("/files/upload", body);
  return res.data.file;
}

export async function createComplaint(orderId: string, input: CreateComplaintInput) {
  const res = await api.post<{ complaint: Complaint }>(`/complaints/orders/${orderId}`, input);
  return res.data.complaint;
}

export async function getMyComplaints() {
  const res = await api.get<{ complaints: Complaint[] }>("/complaints/my");
  return res.data.complaints;
}

export async function getMyComplaint(id: string) {
  const res = await api.get<{ complaint: Complaint }>(`/complaints/my/${id}`);
  return res.data.complaint;
}

export async function getAdminComplaints(filters: ComplaintFilter = {}) {
  const params: Record<string, string> = {};
  if (filters.status) params.status = filters.status;
  if (filters.orderId) params.orderId = filters.orderId;
  if (filters.buyerId) params.buyerId = filters.buyerId;
  if (filters.search) params.search = filters.search;
  const res = await api.get<{ complaints: Complaint[] }>("/complaints/admin", { params });
  return res.data.complaints;
}

export async function getAdminComplaint(id: string) {
  const res = await api.get<{ complaint: Complaint }>(`/complaints/admin/${id}`);
  return res.data.complaint;
}

export async function resolveComplaint(id: string, input: ResolveComplaintInput) {
  const res = await api.post<{ complaint: Complaint }>(`/complaints/admin/${id}/resolve`, input);
  return res.data.complaint;
}
