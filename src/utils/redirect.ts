import type { UserRole } from "../api/types";

export function getRedirectParam(search: string) {
  const params = new URLSearchParams(search);
  return params.get("redirect");
}

export function defaultPathForRole(role: UserRole) {
  if (role === "admin") return "/admin";
  if (role === "pimpinan") return "/laporan";
  return "/akun";
}

export function resolvePostAuthPath(redirect: string | null, role: UserRole) {
  if (!redirect) return defaultPathForRole(role);
  try {
    return decodeURIComponent(redirect);
  } catch {
    return defaultPathForRole(role);
  }
}
