import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Empty, Skeleton, Tag, Typography } from "antd";
import {
  CheckCircleFilled,
  ClockCircleOutlined,
  EnvironmentOutlined,
  FilePdfOutlined,
  ShoppingOutlined,
  ToolOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import { getMyOrders } from "../api/cartOrdersApi";
import type { Order } from "../api/cartOrders";
import { getErrorMessage } from "../api/client";
import { isPendingOrderStatus } from "../utils/format";
import { buyerStatusLabel, statusColor } from "../components/orders/orderStatus";
import {
  DashboardHero,
  DashboardSectionCard,
  DashboardStatGrid,
} from "../components/dashboard/ui";

const { Text, Title } = Typography;
const rp = (n: number) => `Rp ${Number(n).toLocaleString("id-ID")}`;

function railTone(status: string) {
  if (status === "SELESAI" || status === "LUNAS_SELESAI") return "success";
  if (isPendingOrderStatus(status) || status.includes("PENINJAUAN")) return "warning";
  if (status === "DIBATALKAN" || status === "KEDALUWARSA") return "muted";
  if (status === "DIANTAR") return "blue";
  return "blue";
}

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyOrders()
      .then(setOrders)
      .catch((e) => setError(getErrorMessage(e, "Gagal memuat pesanan")))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const pending = orders.filter((order) => isPendingOrderStatus(order.status)).length;
    const done = orders.filter((order) => ["SELESAI", "LUNAS_SELESAI"].includes(order.status)).length;
    const service = orders.filter((order) => order.kind === "SERVICE").length;
    const product = orders.length - service;
    return [
      { label: "Total pesanan", value: orders.length, hint: "Seluruh riwayat pembelian", icon: <ShoppingOutlined />, accent: "blue" as const },
      { label: "Menunggu bayar", value: pending, hint: "Perlu diselesaikan", icon: <ClockCircleOutlined />, accent: "amber" as const },
      { label: "Pesanan selesai", value: done, hint: "Siap diulas", icon: <CheckCircleFilled />, accent: "green" as const },
      { label: "Produk / jasa", value: `${product} / ${service}`, hint: "Jenis pesanan", icon: <ToolOutlined />, accent: "rose" as const },
    ];
  }, [orders]);

  return (
    <div className="space-y-5">
      <DashboardHero
        eyebrow="Pembeli · Pesanan"
        title="Pesanan Saya"
        description="Pantau status pesanan, lanjutkan pembayaran, unduh nota, dan konfirmasi pesanan setelah diterima."
        icon={<ShoppingOutlined />}
        meta={[
          <Text key="total">{orders.length} pesanan tercatat</Text>,
          <Text key="pdf">Bukti PDF tersedia</Text>,
        ]}
        actions={[
          <Link key="catalog" to="/katalog"><Button type="primary">Belanja Lagi</Button></Link>,
          <Link key="services" to="/jasa"><Button>Lihat Jasa</Button></Link>,
        ]}
      />

      <div className="orders-stat-grid"><DashboardStatGrid items={stats} /></div>

      <DashboardSectionCard title="Daftar Pesanan" bodyPadding={0}>
        {loading ? (
          <div className="p-5"><Skeleton active paragraph={{ rows: 6 }} /></div>
        ) : error ? (
          <div className="p-5"><Alert type="error" showIcon message={error} /></div>
        ) : orders.length === 0 ? (
          <div className="dashboard-empty-panel">
            <ShoppingOutlined className="text-4xl text-slate-300" />
            <h3>Belum ada pesanan</h3>
            <p>Mulai dari katalog produk atau pilih jasa BUMDes. Pesanan Anda akan muncul di sini setelah dibuat.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/katalog"><Button type="primary">Jelajahi Produk</Button></Link>
              <Link to="/jasa"><Button>Lihat Jasa</Button></Link>
            </div>
          </div>
        ) : (
          <div>
            {orders.map((order) => (
              <div key={order.id} className="dashboard-order-row sm:flex sm:items-center sm:justify-between">
                <div className="dashboard-order-main">
                  <div className={`dashboard-order-rail dashboard-order-rail--${railTone(order.status)}`} />
                  <div className="min-w-0">
                    <div className="dashboard-order-title">
                      <strong>{order.invoiceNumber}</strong>
                      <Tag color={order.kind === "SERVICE" ? "blue" : "default"}>{order.kind === "SERVICE" ? "JASA" : "PRODUK"}</Tag>
                      <Tag color={statusColor(order.status)}>{buyerStatusLabel(order)}</Tag>
                      {order.documents && order.documents.length > 0 ? <Tag color="green"><FilePdfOutlined /> PDF</Tag> : null}
                    </div>
                    <div className="dashboard-order-meta mt-2">
                      <span><ClockCircleOutlined /> {new Date(order.createdAt).toLocaleString("id-ID")}</span>
                      <span><ShoppingOutlined /> {order.items.length} item</span>
                      <span><EnvironmentOutlined /> {order.kind === "SERVICE" ? "Serah terima di kantor BUMDes" : `Diantar ke: ${order.deliveryAddressSnapshot?.label || "alamat pembeli"}`}</span>
                      {isPendingOrderStatus(order.status) && order.expiresAt ? (
                        <span className="!text-amber-700">Batas bayar: {new Date(order.expiresAt).toLocaleString("id-ID")}</span>
                      ) : null}
                      {order.dpAmount > 0 ? <span>DP {rp(order.dpAmount)} · Sisa {rp(order.remainingAmount)}</span> : null}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex shrink-0 items-center justify-between gap-4 sm:mt-0 sm:flex-col sm:items-end">
                  <div className="dashboard-order-amount">
                    <Text type="secondary" className="text-xs">Total</Text>
                    <Title level={5} className="mb-0!">{rp(order.total)}</Title>
                  </div>
                  <Link to={`/pesanan/${order.id}`}>
                    <Button type="primary">Lihat Detail</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashboardSectionCard>
    </div>
  );
}
