export function formatRupiah(value: number | null | undefined) {
  return `Rp ${Math.round(value ?? 0).toLocaleString("id-ID")}`;
}

export function formatCompactRupiah(value: number | null | undefined) {
  const amount = Math.round(value ?? 0);
  if (amount >= 1_000_000) return `Rp ${(amount / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (amount >= 1_000) return `Rp ${(amount / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 0 })} rb`;
  return formatRupiah(amount);
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export function formatMode(mode: "jam" | "hari", duration?: number) {
  const label = mode === "jam" ? "jam" : "hari";
  return duration ? `${duration} ${label}` : `per ${label}`;
}

export function formatWib(value: string | null | undefined) {
  if (!value) return "-";
  return `${new Date(new Date(value).getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 16).replace("T", " ")} WIB`;
}

export function isPendingOrderStatus(status: string) {
  return status === "MENUNGGU_PEMBAYARAN" || status === "MENUNGGU_PEMBAYARAN_DP";
}
