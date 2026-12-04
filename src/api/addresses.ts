import api from "./client";

export interface Address {
  id: string;
  buyerId: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  rt: string | null;
  rw: string | null;
  kelurahan: string | null;
  kecamatan: string | null;
  kota: string | null;
  provinsi: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  mapUrl: string | null;
  note: string | null;
  isDefault: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AddressInput {
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  rt?: string;
  rw?: string;
  kelurahan?: string;
  kecamatan?: string;
  kota?: string;
  provinsi?: string;
  postalCode?: string;
  latitude?: number | null;
  longitude?: number | null;
  mapUrl?: string;
  note?: string;
  isDefault: boolean;
}

export async function getAddresses() {
  const res = await api.get<{ addresses: Address[] }>("/addresses");
  return res.data.addresses;
}

export async function getAddress(id: string) {
  const res = await api.get<{ address: Address }>(`/addresses/${id}`);
  return res.data.address;
}

export async function createAddress(input: AddressInput) {
  const res = await api.post<{ address: Address }>("/addresses", input);
  return res.data.address;
}

export async function updateAddress(id: string, input: AddressInput) {
  const res = await api.patch<{ address: Address }>(`/addresses/${id}`, input);
  return res.data.address;
}

export async function deleteAddress(id: string) {
  await api.delete(`/addresses/${id}`);
}

export async function setDefaultAddress(id: string) {
  const res = await api.post<{ address: Address }>(`/addresses/${id}/default`, {});
  return res.data.address;
}
