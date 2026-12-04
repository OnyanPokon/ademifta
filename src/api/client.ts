import axios from "axios";

export const TOKEN_KEY = "mb_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  config.headers = config.headers ?? {};
  config.headers["ngrok-skip-browser-warning"] = "1";
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

export function getErrorMessage(err: unknown, fallback = "Terjadi kesalahan") {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.message;
    if (typeof msg === "string" && msg) return msg;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
