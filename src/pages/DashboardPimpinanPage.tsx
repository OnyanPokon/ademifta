import { useEffect, useMemo, useState } from "react";
import { Alert, App, Empty, Progress, Skeleton, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { DollarOutlined, RiseOutlined, ShoppingCartOutlined, ShoppingOutlined, TrophyOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import {
  getLeaderAnalytics,
  type AnalyticsFilter,
  type AnalyticsTransaction,
  type AnalyticsTransactionItem,
  type LeaderDashboard,
  type StatusBucket,
  type TopItem,
} from "../api/analytics";
import { getErrorMessage } from "../api/client";
import { AnalyticsFilterBar } from "../components/analytics/AnalyticsFilterBar";
import { AnalyticsTrendChart } from "../components/analytics/AnalyticsTrendChart";
import { OrderStatusTag, PaymentStatusTag } from "../components/analytics/AnalyticsStatusTags";
import { DashboardPageHeader, DashboardSectionCard, DashboardStatGrid, DashboardTableCard } from "../components/dashboard/ui";
import { useAuth } from "../contexts/AuthContext";
import { formatDateTime, formatRupiah, formatWib } from "../utils/format";

const { Text } = Typography;

const INITIAL_FILTER: AnalyticsFilter = { preset: "all", page: 1, pageSize: 20 };

function MetricCards({ data }: { data: LeaderDashboard }) {
  const avg = data.summary.transactionCount ? data.summary.omzet / data.summary.transactionCount : 0;
  return (
    <DashboardStatGrid
      columns={4}
      items={[
        { label: "Omzet berbayar", value: formatRupiah(data.summary.omzet), hint: "Total pendapatan masuk", icon: <DollarOutlined />, accent: "blue" },
        { label: "Transaksi berbayar", value: data.summary.transactionCount, hint: "Pembayaran terverifikasi", icon: <RiseOutlined />, accent: "green" },
        { label: "Total pesanan", value: data.summary.totalOrders, hint: `${data.summary.qty} item terjual`, icon: <ShoppingCartOutlined />, accent: "amber" },
        { label: "Rata-rata transaksi", value: formatRupiah(avg), hint: "Per transaksi berbayar", icon: <ShoppingOutlined />, accent: "rose" },
      ]}
    />
  );
}

export function DashboardPimpinanPage() {
  const { message } = App.useApp();
  const { user } = useAuth();
  const [filter, setFilter] = useState<AnalyticsFilter>(INITIAL_FILTER);
  const [data, setData] = useState<LeaderDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getLeaderAnalytics(filter)
      .then((result) => { if (active) setData(result); })
      .catch((error) => {
        if (active) {
          setData(null);
          message.error(getErrorMessage(error, "Gagal memuat dashboard pimpinan"));
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filter, message]);

  const maxTopOmzet = useMemo(() => Math.max(1, ...(data?.topItems.map((i) => i.omzet) ?? [1])), [data?.topItems]);
  const topItemColumns: ColumnsType<TopItem> = [
    {
      title: "Item",
      render: (_, item, idx) => (
        <div className="min-w-0 py-1">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-[11px] font-semibold text-slate-500">{idx + 1}</span>
            <Link to={item.targetKind === "PRODUCT" ? `/laporan/produk/${item.targetId}` : `/laporan/jasa/${item.targetId}`} className="truncate font-medium text-slate-800">
              {item.name}
            </Link>
            <Tag color={item.targetKind === "PRODUCT" ? "blue" : "purple"} className="!m-0 !text-[11px]">{item.targetKind === "PRODUCT" ? "Produk" : "Jasa"}</Tag>
          </div>
          <div className="mt-1.5 pl-7">
            <Progress percent={Math.round((item.omzet / maxTopOmzet) * 100)} showInfo={false} size="small" strokeColor="#2563eb" trailColor="#e2e8f0" />
          </div>
        </div>
      ),
    },
    { title: "Qty", dataIndex: "qty", width: 72, align: "right", render: (v: number) => <span className="text-slate-600">{v}</span> },
    { title: "Omzet", dataIndex: "omzet", width: 140, align: "right", render: (v: number) => <span className="font-semibold text-slate-800">{formatRupiah(v)}</span> },
  ];

  const statusTotal = useMemo(() => Math.max(1, (data?.statusDistribution ?? []).reduce((s, r) => s + r.count, 0)), [data?.statusDistribution]);
  const statusColumns: ColumnsType<StatusBucket> = [
    { title: "Status", dataIndex: "label", render: (v: string) => <span className="text-slate-700">{v}</span> },
    {
      title: "Pesanan",
      dataIndex: "count",
      width: 180,
      render: (count: number) => (
        <div className="flex items-center gap-2">
          <Progress percent={Math.round((count / statusTotal) * 100)} showInfo={false} size="small" className="!m-0 min-w-0 flex-1" />
          <span className="w-8 text-right text-sm font-medium text-slate-700">{count}</span>
        </div>
      ),
    },
  ];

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
      width: 200,
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Text strong>{row.buyerName}</Text>
          <Text type="secondary" className="text-xs">{row.buyerPhone}</Text>
        </Space>
      ),
    },
    {
      title: "Item",
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Text>{row.itemName}</Text>
          {row.variantName ? <Text type="secondary" className="text-xs">Varian: {row.variantName}</Text> : null}
          {row.duration ? <Text type="secondary" className="text-xs">{row.duration} {row.durationMode}</Text> : null}
        </Space>
      ),
    },
    { title: "Qty", dataIndex: "qty", width: 70, align: "right" },
    { title: "Nominal", dataIndex: "nominal", width: 140, align: "right", render: (value: number) => formatRupiah(value) },
    { title: "Dibayar", dataIndex: "allocatedPaid", width: 140, align: "right", render: (value: number) => formatRupiah(value) },
    { title: "Status", dataIndex: "status", width: 210, render: (_, row) => <OrderStatusTag status={row.status} /> },
    { title: "Pembayaran", dataIndex: "paymentStatus", width: 120, render: (_, row) => <PaymentStatusTag status={row.paymentStatus} /> },
  ];

  return (
    <div className="space-y-5">
      <DashboardPageHeader
        title="Dashboard"
        description="Ringkasan performa penjualan, tren omzet, dan aktivitas transaksi."
        badge={user?.role === "pimpinan" ? <Tag color="blue">Mode baca saja</Tag> : undefined}
      />
      {user?.role === "pimpinan" ? <Alert type="info" showIcon message="Anda dapat melihat seluruh data, namun tidak dapat melakukan perubahan operasional." /> : null}

      {loading && !data ? <Skeleton active paragraph={{ rows: 8 }} /> : data ? <MetricCards data={data} /> : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <DashboardSectionCard
          className="xl:col-span-8"
          title={<div className="flex items-center gap-2"><RiseOutlined className="text-blue-600" /><span>Tren Omzet</span></div>}
          extra={<Text type="secondary" className="text-xs">{data?.period.from ?? "awal"} – {data?.period.to ?? "terkini"} · {data?.period.groupBy}</Text>}
        >
          {loading ? <Skeleton active paragraph={{ rows: 5 }} /> : data ? <AnalyticsTrendChart data={data.trend} /> : <Empty description="Data tren belum tersedia" />}
        </DashboardSectionCard>

        <DashboardTableCard
          className="xl:col-span-4"
          title={<div className="flex items-center gap-2"><span>Status Pesanan</span></div>}
          tableProps={{
            rowKey: "status",
            columns: statusColumns,
            dataSource: data?.statusDistribution.filter((row) => row.count > 0) ?? [],
            pagination: false,
            size: "small",
            loading,
            locale: { emptyText: "Belum ada pesanan" },
          }}
        />
      </div>

      <DashboardTableCard
        title={<div className="flex items-center gap-2"><TrophyOutlined className="text-amber-500" /><span>Item Terlaris</span></div>}
        extra={<Text type="secondary" className="text-xs">Berdasarkan omzet</Text>}
        tableProps={{
          rowKey: (row: TopItem) => `${row.targetKind}-${row.targetId}`,
          columns: topItemColumns,
          dataSource: data?.topItems ?? [],
          pagination: false,
          size: "small",
          loading,
          locale: { emptyText: "Belum ada item terjual pada periode ini" },
        }}
      />

      <DashboardTableCard
        title="Transaksi Terbaru"
        toolbar={<AnalyticsFilterBar value={filter} onChange={setFilter} showStatus={false} loading={loading} />}
        tableProps={{
          rowKey: "orderId",
          columns: transactionColumns,
          dataSource: data?.transactions ?? [],
          size: "small",
          loading,
          scroll: { x: 1200 },
          locale: { emptyText: "Belum ada transaksi pada filter ini" },
          expandable: {
            expandedRowRender: (row: AnalyticsTransaction) => (
              <div className="space-y-1 px-2 py-1">
                {row.items.map((item: AnalyticsTransactionItem, index: number) => (
                  <div key={`${row.orderId}-${index}`} className="flex justify-between gap-4 text-sm text-slate-600">
                    <span>{item.name}{item.variant ? ` (${item.variant})` : ""} × {item.qty}</span>
                    <span className="font-medium">{formatRupiah(item.nominal)}</span>
                  </div>
                ))}
                <div className="pt-1 text-xs text-slate-400">Dibuat: {formatDateTime(row.createdAt)} · Sisa tagihan: {formatRupiah(row.remainingAmount)}</div>
              </div>
            ),
          },
          pagination: { current: data?.pagination.page ?? 1, pageSize: data?.pagination.pageSize ?? 20, total: data?.pagination.total ?? 0, showSizeChanger: true },
          onChange: (pagination) => setFilter((current) => ({ ...current, page: pagination.current ?? 1, pageSize: pagination.pageSize ?? 20 })),
        }}
      />
    </div>
  );
}
