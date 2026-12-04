export type UserRole = "admin" | "pimpinan" | "pembeli";

export interface AuthUser {
  id: string;
  fullName: string;
  phone: string;
  role: UserRole;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface ManagedUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
}

export type AccountRoleFilter = UserRole | "internal";
