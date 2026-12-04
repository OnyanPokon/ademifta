import { useEffect, useState } from "react";
import { Alert, Button, Select, Space, Tag, Typography } from "antd";
import type { TableProps } from "antd";
import { Link, useSearchParams } from "react-router-dom";
import { getAdminOrders } from "../api/cartOrdersApi";
import type { AdminOrderFilter } from "../api/cartOrdersApi";
import type { Order, OrderStatus } from "../api/cartOrders";
import { getErrorMessage } from "../api/client";
import { ORDER_STATUS_LABELS, statusColor, statusLabel } from "../components/orders/orderStatus";
import { DashboardPageHeader } from "../components/dashboard/ui";
import { DashboardFilterBar } from "../components/dashboard/DashboardFilterBar";
import { DashboardTableCard } from "../components/dashboard/DashboardTableCard";
import { formatDateTime, formatRupiah } from "../utils/format";

const { Text } = Typography;

export function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const buyerId = searchParams.get("buyerId") ?? undefined;
  const productId = searchParams.get("productId") ?? undefined;
  const serviceId = searchParams.get("serviceId") ?? undefined;
  const [orders, setOrders] = useState<Order[]>([]);
  const [filters, setFilters] = useState<AdminOrderFilter>({ buyerId, productId, serviceId });
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const activeSourceLabel = [
    buyerId ? "satu akun pembeli" : null,
    productId ? "produk terpilih" : null,
    serviceId ? "jasa terpilih" : null,
  ].filter(Boolean).join(" · ");

  useEffect(() => {
    setFilters((prev) => ({ ...prev, buyerId, productId, serviceId }));
  }, [buyerId, productId, serviceId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getAdminOrders(filters)
      .then((data) => { if (active) { setOrders(data); setError(null); } })
      .catch((e) => { if (active) setError(getErrorMessage(e, "Gagal memuat daftar pesanan")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters]);

  const columns: TableProps<Order>["columns"] = [
    {
      title: "Invoice",
      dataIndex: "invoiceNumber",
      render: (value: string, order) => (
        <Space direction="vertical" size={0}>
          <Link to={`/admin/pesanan/${order.id}`}><Text strong>{value}</Text></Link>
          <Text type="secondary" className="text-xs">{formatDateTime(order.createdAt)}</Text>
        </Space>
      ),
    },
    {
      title: "Pembeli",
      key: "buyer",
      render: (_, order) => (
        <Space direction="vertical" size={0}>
          <Text>{order.buyerName || order.buyerNameSnapshot || "-"}</Text>
          <Text type="secondary" className="text-xs">{order.buyerPhone || order.buyerPhoneSnapshot || "-"}</Text>
        </Space>
      ),
    },
    {
      title: "Jenis",
      dataIndex: "kind",
      render: (value: Order["kind"]) => <Tag color={value === "SERVICE" ? "blue" : "default"}>{value === "SERVICE" ? "JASA" : "PRODUK"}</Tag>,
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (value: OrderStatus, order) => <Tag color={statusColor(value)}>{order.statusLabel || statusLabel(value)}</Tag>,
    },
    {
      title: "Total",
      dataIndex: "total",
      render: (value: number) => formatRupiah(value),
    },
    {
      title: "Sisa",
      dataIndex: "remainingAmount",
      render: (value: number) => (value > 0 ? <Text type="warning">{formatRupiah(value)}</Text> : "-"),
    },
    {
      title: "Pengiriman",
      key: "delivery",
      render: (_, order) => order.kind === "PRODUCT"
        ? (order.deliveryAddressSnapshot?.recipientName
          ? `${order.deliveryAddressSnapshot.label ?? "Alamat"} · ${order.deliveryAddressSnapshot.recipientName} · ${order.deliveryAddressSnapshot.phone ?? "-"}`
          : "Alamat tidak tersedia")
        : "Serah terima di kantor BUMDes",
    },
    {
      title: "Pembayaran",
      key: "payment",
      render: (_, order) => (
        <Space direction="vertical" size={0}>
          <Text>{formatRupiah(order.paidAmount || 0)} / {formatRupiah(order.total)}</Text>
          <Text type="secondary" className="text-xs">{order.paidAt ? formatDateTime(order.paidAt) : "Belum dibayar"}</Text>
        </Space>
      ),
    },
    {
      title: "Laporan",
      key: "complaint",
      render: (_, order) => order.complaint
        ? <Tag color={order.complaint.status === "OPEN" ? "red" : "green"}>{order.complaint.status === "OPEN" ? "Ada laporan" : "Ditangani"}</Tag>
        : "-",
    },
    {
      title: "Peninjauan",
      key: "review",
      render: (_, order) => (
        <Space direction="vertical" size={0}>
          {order.paymentReviewFlag ? <Tag color={order.paymentReviewHandled ? "gold" : "red"}>{order.paymentReviewHandled ? "Ditangani" : "Perlu peninjauan"}</Tag> : null}
          {order.manualRefundFlag ? <Tag color="red">Refund manual</Tag> : null}
          {!order.paymentReviewFlag && !order.manualRefundFlag ? "-" : null}
        </Space>
      ),
    },
    {
      title: "Aksi",
      key: "action",
      render: (_, order) => <Link to={`/admin/pesanan/${order.id}`}>Lihat Detail</Link>,
    },
  ];

  return (
    <div className="space-y-4">
      <DashboardPageHeader
        title="Pesanan Masuk"
        description="Pantau transaksi produk dan jasa, lengkapi transisi operasional, pelunasan, dan penanganan kasus."
      />
      {error ? <Alert type="error" showIcon message={error} /> : null}
      {activeSourceLabel ? (
        <Alert
          type="info"
          showIcon
          message="Filter pesanan aktif"
          description={`Daftar ini dibatasi pada ${activeSourceLabel}.`}
          action={
            <Button
              size="small"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.delete("buyerId");
                next.delete("productId");
                next.delete("serviceId");
                setSearchParams(next);
              }}
            >
              Hapus filter
            </Button>
          }
        />
      ) : null}
      <DashboardTableCard
        title="Daftar pesanan"
        toolbar={
          <DashboardFilterBar
            search={searchText}
            searchPlaceholder="Cari invoice/nama/no. HP"
            onSearchChange={setSearchText}
            onSearch={() => setFilters((prev) => ({ ...prev, search: searchText.trim() || undefined }))}
            activeFilterCount={[filters.status, filters.kind, filters.needsReview !== undefined, filters.hasComplaint !== undefined, productId, serviceId].filter(Boolean).length}
            resultLabel={`Menampilkan ${orders.length} pesanan`}
            filters={[
              <div key="status"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Status</Text><Select className="w-full" allowClear placeholder="Semua status" value={filters.status} onChange={(status) => setFilters((prev) => ({ ...prev, status }))} options={(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((status) => ({ value: status, label: statusLabel(status) }))} /></div>,
              <div key="kind"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Jenis</Text><Select className="w-full" allowClear placeholder="Semua jenis" value={filters.kind} onChange={(kind) => setFilters((prev) => ({ ...prev, kind }))} options={[{ value: "PRODUCT", label: "Produk" }, { value: "SERVICE", label: "Jasa" }]} /></div>,
              <div key="flag"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Flag</Text><Select className="w-full" allowClear placeholder="Semua flag" value={filters.needsReview === undefined ? undefined : filters.needsReview ? "true" : "false"} onChange={(value) => setFilters((prev) => ({ ...prev, needsReview: value === undefined ? undefined : value === "true" }))} options={[{ value: "true", label: "Perlu peninjauan" }, { value: "false", label: "Tanpa flag" }]} /></div>,
              <div key="complaint"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Laporan</Text><Select className="w-full" allowClear placeholder="Semua laporan" value={filters.hasComplaint === undefined ? undefined : filters.hasComplaint ? "true" : "false"} onChange={(value) => setFilters((prev) => ({ ...prev, hasComplaint: value === undefined ? undefined : value === "true" }))} options={[{ value: "true", label: "Ada laporan" }, { value: "false", label: "Tanpa laporan" }]} /></div>,
            ]}
            onReset={() => { setSearchText(""); setFilters({ buyerId, productId, serviceId }); }}
            onApply={() => setFilters((prev) => ({ ...prev, search: searchText.trim() || undefined }))}
          />
        }
        tableProps={{
          rowKey: "id",
          loading,
          dataSource: orders,
          columns,
          pagination: { pageSize: 10, showSizeChanger: false },
          scroll: { x: 1400 },
          locale: { emptyText: "Belum ada pesanan" },
        }}
      />
    </div>
  );
}
