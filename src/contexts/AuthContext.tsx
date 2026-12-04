import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { TOKEN_KEY } from "../api/client";
import * as authApi from "../api/auth";
import type { AuthUser } from "../api/types";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  register: (data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  updateName: (fullName: string) => Promise<void>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) { setUser(null); return; }
    try { setUser(await authApi.getMe()); }
    catch { localStorage.removeItem(TOKEN_KEY); setUser(null); }
  }, []);

  useEffect(() => { (async () => { await refreshMe(); setLoading(false); })(); }, [refreshMe]);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await authApi.login({ identifier, password });
    localStorage.setItem(TOKEN_KEY, res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (data: { fullName: string; email: string; phone: string; password: string }) => {
    const res = await authApi.register(data);
    localStorage.setItem(TOKEN_KEY, res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); }
    finally { localStorage.removeItem(TOKEN_KEY); setUser(null); }
  }, []);

  const updateName = useCallback(async (fullName: string) => { setUser(await authApi.updateName(fullName)); }, []);
  const changePassword = useCallback(async (oldPassword: string, newPassword: string) => { await authApi.changePassword({ oldPassword, newPassword }); }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, refreshMe, updateName, changePassword }), [user, loading, login, register, logout, refreshMe, updateName, changePassword]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus digunakan di dalam AuthProvider");
  return ctx;
}
