import { useEffect, useState } from "react";
import { Alert, App, Empty, Skeleton, Space, Statistic, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { Link, useParams } from "react-router-dom";
import {
  getProductAnalytics,
  getServiceAnalytics,
  type AnalyticsFilter,
  type AnalyticsTransaction,
  type ProductDashboard,
  type ServiceDashboard,
  type ServiceScheduleItem,
} from "../api/analytics";
import { getErrorMessage } from "../api/client";
import { AnalyticsFilterBar } from "../components/analytics/AnalyticsFilterBar";
import { AnalyticsReviewPanel } from "../components/analytics/AnalyticsReviewPanel";
import { AnalyticsTrendChart } from "../components/analytics/AnalyticsTrendChart";
import { OrderStatusTag, PaymentStatusTag } from "../components/analytics/AnalyticsStatusTags";
import {
  DashboardPageHeader,
  DashboardSectionCard,
  DashboardStatGrid,
  DashboardTableCard,
  type DashboardStatItem,
} from "../components/dashboard/ui";
import { useAuth } from "../contexts/AuthContext";
import { formatRupiah, formatWib } from "../utils/format";

const { Text } = Typography;

type DashboardData = ProductDashboard | ServiceDashboard;
type DashboardKind = "PRODUCT" | "SERVICE";

const INITIAL_FILTER: AnalyticsFilter = { preset: "all", page: 1, pageSize: 20 };

function StatCards({ data, kind }: { data: DashboardData; kind: DashboardKind }) {
  const items: DashboardStatItem[] = kind === "PRODUCT"
    ? [
        { label: "Omzet berbayar", value: formatRupiah(data.summary.omzet), accent: "blue" },
        { label: "Penjualan", value: data.summary.transactionCount, accent: "green" },
        { label: "Item terjual", value: data.summary.qty, accent: "amber" },
        { label: "Stok saat ini", value: (data as ProductDashboard).summary.stokSaatIni },
      ]
    : [
        { label: "Omzet berbayar", value: formatRupiah(data.summary.omzet), accent: "blue" },
        { label: "Booking", value: (data as ServiceDashboard).summary.bookingCount, accent: "green" },
        { label: "Item terjual", value: data.summary.qty, accent: "amber" },
        { label: "Total pesanan", value: data.summary.totalOrders },
      ];
  return <DashboardStatGrid items={items} />;
}

export function DashboardDetailPage({ kind }: { kind: DashboardKind }) {
  const { id } = useParams<{ id: string }>();
  const { message } = App.useApp();
  const { user } = useAuth();
  const [filter, setFilter] = useState<AnalyticsFilter>(INITIAL_FILTER);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const label = kind === "PRODUCT" ? "Produk" : "Jasa";

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    const request = kind === "PRODUCT" ? getProductAnalytics(id, filter) : getServiceAnalytics(id, filter);
    request
      .then((result) => { if (active) setData(result); })
      .catch((error) => {
        if (active) {
          setData(null);
          message.error(getErrorMessage(error, `Gagal memuat dashboard ${label.toLowerCase()}`));
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, kind, filter, label, message]);

  if (!id) return <Empty description="Identitas item tidak ditemukan" />;

  const transactionColumns: ColumnsType<AnalyticsTransaction> = [
    {
      title: "Invoice",
      dataIndex: "invoiceNumber",
      width: 180,
      render: (value: string, row) => (
        <Space direction="vertical" size={0}>
          <Link to={`/admin/pesanan/${row.orderId}`}>{value}</Link>
          <Text type="secondary" className="text-xs">{formatWib(row.createdAt)}</Text>
        </Space>
      ),
    },
    {
      title: "Pembeli",
      width: 190,
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Text strong>{row.buyerName}</Text>
          <Text type="secondary" className="text-xs">{row.buyerPhone}</Text>
        </Space>
      ),
    },
    ...(kind === "PRODUCT"
      ? [
          {
            title: "Varian",
            dataIndex: "variantName",
            width: 160,
            render: (value: string | null) => value || <Text type="secondary">-</Text>,
          } satisfies ColumnsType<AnalyticsTransaction>[number],
        ]
      : [
          {
            title: "Jadwal",
            width: 210,
            render: (_, row: AnalyticsTransaction) => (
              <Space direction="vertical" size={0}>
                <Text>{formatWib(row.startsAt)}</Text>
                <Text type="secondary" className="text-xs">s.d. {formatWib(row.endsAt)}</Text>
              </Space>
            ),
          } satisfies ColumnsType<AnalyticsTransaction>[number],
          {
            title: "Durasi",
            width: 110,
            render: (_, row: AnalyticsTransaction) => row.duration
              ? `${row.duration} ${row.durationMode}`
              : <Text type="secondary">-</Text>,
          } satisfies ColumnsType<AnalyticsTransaction>[number],
          {
            title: "Unit",
            dataIndex: "unitCode",
            width: 100,
            render: (value: string | null) => value || <Text type="secondary">-</Text>,
          } satisfies ColumnsType<AnalyticsTransaction>[number],
        ]),
    { title: "Qty", dataIndex: "qty", width: 70, align: "right" },
    { title: "Nominal", dataIndex: "nominal", width: 140, align: "right", render: (value: number) => formatRupiah(value) },
    { title: "Dibayar", dataIndex: "allocatedPaid", width: 140, align: "right", render: (value: number) => formatRupiah(value) },
    { title: "Status", dataIndex: "statusLabel", width: 210, render: (value: string) => <Tag>{value}</Tag> },
    { title: "Pembayaran", dataIndex: "paymentStatus", width: 120, render: (_, row) => <PaymentStatusTag status={row.paymentStatus} /> },
  ];

  const scheduleColumns: ColumnsType<ServiceScheduleItem> = [
    { title: "Invoice", dataIndex: "invoiceNumber", width: 170 },
    { title: "Pembeli", dataIndex: "buyerName" },
    { title: "Mulai", render: (_, row) => formatWib(row.startsAt) },
    { title: "Selesai", render: (_, row) => formatWib(row.endsAt) },
    { title: "Durasi", render: (_, row) => row.duration ? `${row.duration} ${row.durationMode}` : "-" },
    { title: "Unit", dataIndex: "unitCode", render: (value: string | null) => value || "-" },
    { title: "Status", render: (_, row) => <OrderStatusTag status={row.status} /> },
  ];

  return (
    <div className="space-y-4">
      <DashboardPageHeader
        eyebrow="Laporan · Analitik"
        title={`Dashboard ${label}: ${data?.item.name ?? "Memuat..."}`}
        description="Metrik penjualan, tren, riwayat transaksi, dan kualitas layanan berbasis bukti pesanan yang sebenarnya."
      />
      {user?.role === "pimpinan" ? (
        <Alert type="info" showIcon message="Mode baca saja" />
      ) : null}
      {data ? <StatCards data={data} kind={kind} /> : null}

      <DashboardSectionCard title="Tren omzet">
        <div className="mb-4">
          <Text type="secondary" className="text-sm">
            Periode: {data?.period.from ?? "awal data"} s.d. {data?.period.to ?? "terkini"} · granularitas {data?.period.groupBy} · {data?.period.timezone}
          </Text>
        </div>
        {loading ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : data ? (
          <AnalyticsTrendChart data={data.trend} />
        ) : null}
      </DashboardSectionCard>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {kind === "PRODUCT" && data ? (
            <DashboardTableCard
              title="Stok & varian"
              toolbar={
                <div className="flex flex-wrap gap-6">
                  <Statistic title="Stok tersedia" value={(data as ProductDashboard).stock.current} />
                  <Statistic title="Stok tercatat" value={(data as ProductDashboard).stock.onHand} />
                  <Statistic title="Dipesan" value={(data as ProductDashboard).stock.reserved} />
                </div>
              }
              tableProps={{
                rowKey: "id",
                size: "small",
                pagination: false,
                loading,
                dataSource: (data as ProductDashboard).stock.variants,
                locale: { emptyText: "Produk ini tidak memakai varian" },
                columns: [
                  { title: "Varian", dataIndex: "name" },
                  { title: "Harga", dataIndex: "price", align: "right", render: (value: number) => formatRupiah(value) },
                  { title: "Stok", dataIndex: "stock", align: "right" },
                  { title: "Terjual", dataIndex: "soldQty", align: "right" },
                ],
              }}
            />
          ) : null}
          {kind === "SERVICE" && data ? (
            <DashboardSectionCard title="Kapasitas & jadwal">
              <Space direction="vertical" size={16} className="w-full">
                <div className="flex flex-wrap gap-6">
                  <Statistic title="Total unit" value={(data as ServiceDashboard).capacity.unitCount} />
                  <Statistic title="Unit aktif" value={(data as ServiceDashboard).capacity.activeUnitCount} />
                  <Statistic title="Unit terpakai" value={(data as ServiceDashboard).capacity.bookedUnitCount} />
                </div>
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  loading={loading}
                  dataSource={(data as ServiceDashboard).capacity.units}
                  columns={[
                    { title: "Kode", dataIndex: "code" },
                    { title: "Nama", dataIndex: "name" },
                    { title: "Aktif", render: (_, row) => <Tag color={row.isActive ? "green" : "default"}>{row.isActive ? "Ya" : "Tidak"}</Tag> },
                    { title: "Booking berjalan", dataIndex: "activeBookings", align: "right" },
                  ]}
                />
                <Text strong>Riwayat & kalender jadwal</Text>
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  loading={loading}
                  scroll={{ x: 800 }}
                  dataSource={(data as ServiceDashboard).schedule}
                  columns={scheduleColumns}
                  locale={{ emptyText: "Belum ada jadwal pada periode ini" }}
                />
              </Space>
            </DashboardSectionCard>
          ) : null}
        </div>
        <DashboardSectionCard className="xl:col-span-5" title="Ringkasan ulasan">
          {data ? <AnalyticsReviewPanel summary={data.reviews.summary} recent={data.reviews.recent} /> : null}
        </DashboardSectionCard>
      </div>

      <DashboardTableCard
        title="Riwayat transaksi"
        toolbar={<AnalyticsFilterBar value={filter} onChange={setFilter} loading={loading} />}
        tableProps={{
          rowKey: "orderId",
          columns: transactionColumns,
          dataSource: data?.transactions ?? [],
          size: "small",
          loading,
          scroll: { x: 1200 },
          locale: { emptyText: "Belum ada transaksi pada filter ini" },
          pagination: {
            current: data?.pagination.page ?? 1,
            pageSize: data?.pagination.pageSize ?? 20,
            total: data?.pagination.total ?? 0,
            showSizeChanger: true,
          },
          onChange: (pagination) => setFilter((current) => ({
            ...current,
            page: pagination.current ?? 1,
            pageSize: pagination.pageSize ?? 20,
          })),
        }}
      />
    </div>
  );
}
