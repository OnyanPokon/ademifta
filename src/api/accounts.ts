import api from "./client";
import type { Order } from "./cartOrders";
import type { AccountRoleFilter, ManagedUser } from "./types";

export async function getManagedUsers(
  role?: AccountRoleFilter,
  search?: string,
): Promise<ManagedUser[]> {
  const params: Record<string, string> = {};
  if (role) params.role = role;
  if (search) params.search = search;
  const res = await api.get<{ users: ManagedUser[] }>("/accounts", { params });
  return res.data.users;
}

export async function createInternalAccount(data: {
  fullName: string;
  phone: string;
  password: string;
  role: "admin" | "pimpinan";
}): Promise<ManagedUser> {
  const res = await api.post<{ user: ManagedUser }>("/accounts", data);
  return res.data.user;
}

export async function setAccountActive(
  id: string,
  isActive: boolean,
): Promise<ManagedUser> {
  const res = await api.patch<{ user: ManagedUser }>(`/accounts/${id}/status`, {
    isActive,
  });
  return res.data.user;
}

export async function updateAccountPhone(
  id: string,
  phone: string,
): Promise<ManagedUser> {
  const res = await api.patch<{ user: ManagedUser }>(`/accounts/${id}/phone`, {
    phone,
  });
  return res.data.user;
}

export async function resetAccountPassword(
  id: string,
  newPassword: string,
): Promise<void> {
  await api.post(`/accounts/${id}/reset-password`, { newPassword });
}

export async function getBuyerOrders(id: string): Promise<Order[]> {
  const res = await api.get<{ orders: Order[] }>(`/accounts/${id}/orders`);
  return res.data.orders;
}
