import api from "./client";
import type { BumdesProfile, Banner, KeunggulanItem, LandingContent } from "./site";

export async function getProfile(): Promise<BumdesProfile> {
  const res = await api.get<{ profile: BumdesProfile }>("/profile");
  return res.data.profile;
}

export async function updateProfile(data: {
  name: string;
  description: string;
  address: string;
  contactWa: string;
  pickupHours: string;
  logoKey?: string | null;
  logoUrl?: string | null;
}): Promise<BumdesProfile> {
  const res = await api.put<{ profile: BumdesProfile }>("/profile", data);
  return res.data.profile;
}

export async function getActiveBanners(): Promise<Banner[]> {
  const res = await api.get<{ banners: Banner[] }>("/banners");
  return res.data.banners;
}

export async function getAllBanners(): Promise<Banner[]> {
  const res = await api.get<{ banners: Banner[] }>("/banners/admin");
  return res.data.banners;
}

export async function createBanner(data: {
  title?: string | null;
  imageKey: string;
  imageUrl: string;
  linkType?: string | null;
  linkValue?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<Banner> {
  const res = await api.post<{ banner: Banner }>("/banners", data);
  return res.data.banner;
}

export async function updateBanner(
  id: string,
  data: {
    title?: string | null;
    imageKey: string;
    imageUrl: string;
    linkType?: string | null;
    linkValue?: string | null;
    isActive: boolean;
    sortOrder: number;
  },
): Promise<Banner> {
  const res = await api.put<{ banner: Banner }>(`/banners/${id}`, data);
  return res.data.banner;
}

export async function deleteBanner(id: string): Promise<void> {
  await api.delete(`/banners/${id}`);
}

export async function reorderBanners(orderedIds: string[]): Promise<Banner[]> {
  const res = await api.put<{ banners: Banner[] }>("/banners/reorder", { orderedIds });
  return res.data.banners;
}

export async function getLandingContent(): Promise<{ content: LandingContent; profile: BumdesProfile }> {
  const res = await api.get<{ content: LandingContent; profile: BumdesProfile }>("/landing-content");
  return res.data;
}

export async function updateLandingContent(data: {
  keunggulan: KeunggulanItem[];
  footerNote: string;
}): Promise<LandingContent> {
  const res = await api.put<{ content: LandingContent }>("/landing-content", data);
  return res.data.content;
}

export async function uploadFile(file: File): Promise<{ key: string; url: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await api.post<{ file: { key: string; url: string } }>("/files/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.file;
}
