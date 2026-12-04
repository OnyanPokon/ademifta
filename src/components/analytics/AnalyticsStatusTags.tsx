import { Tag } from "antd";
import type { OrderStatus } from "../../api/cartOrders";
import type { PaymentStatusFilter } from "../../api/analytics";
import { statusColor, statusLabel } from "../orders/orderStatus";

const PAYMENT_TAGS: Record<PaymentStatusFilter, { color: string; label: string }> = {
  LUNAS: { color: "green", label: "Lunas" },
  DP: { color: "blue", label: "DP" },
  MENUNGGU: { color: "orange", label: "Menunggu pembayaran" },
  BATAL: { color: "red", label: "Batal" },
  KEDALUWARSA: { color: "default", label: "Kedaluwarsa" },
};

export function OrderStatusTag({ status }: { status: OrderStatus }) {
  return <Tag color={statusColor(status)}>{statusLabel(status)}</Tag>;
}

export function PaymentStatusTag({ status }: { status: PaymentStatusFilter }) {
  const tag = PAYMENT_TAGS[status];
  return <Tag color={tag.color}>{tag.label}</Tag>;
}
