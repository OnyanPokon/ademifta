import api from "./client";
import type { AuthResponse, AuthUser } from "./types";

export async function register(data: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await api.post<AuthResponse>("/auth/register", data);
  return res.data;
}

export async function login(data: {
  identifier: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await api.post<AuthResponse>("/auth/login", data);
  return res.data;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

export async function getMe(): Promise<AuthUser> {
  const res = await api.get<{ user: AuthUser }>("/auth/me");
  return res.data.user;
}

export async function updateName(fullName: string): Promise<AuthUser> {
  const res = await api.patch<{ user: AuthUser }>("/auth/me/name", { fullName });
  return res.data.user;
}

export async function changePassword(data: {
  oldPassword: string;
  newPassword: string;
}): Promise<void> {
  await api.patch("/auth/me/password", data);
}
