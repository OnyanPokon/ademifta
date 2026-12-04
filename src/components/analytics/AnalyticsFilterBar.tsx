import { DatePicker, Segmented, Select } from "antd";
import dayjs from "dayjs";
import {
  ORDER_STATUS_LABELS,
} from "../orders/orderStatus";
import type { OrderStatus } from "../../api/cartOrders";
import type {
  AnalyticsFilter,
  AnalyticsGranularity,
  AnalyticsPreset,
} from "../../api/analytics";
import { DashboardFilterBar } from "../dashboard/DashboardFilterBar";

const PRESET_OPTIONS: { label: string; value: AnalyticsPreset }[] = [
  { label: "Semua", value: "all" },
  { label: "Hari ini", value: "today" },
  { label: "7 hari", value: "7d" },
  { label: "30 hari", value: "30d" },
  { label: "Bulan ini", value: "this_month" },
];

const GRANULARITY_OPTIONS: { label: string; value: AnalyticsGranularity }[] = [
  { label: "Harian", value: "hari" },
  { label: "Mingguan", value: "minggu" },
  { label: "Bulanan", value: "bulan" },
];

const STATUS_OPTIONS = (Object.entries(ORDER_STATUS_LABELS) as [OrderStatus, string][]).map(([value, label]) => ({
  value,
  label,
}));

interface Props {
  value: AnalyticsFilter;
  onChange: (next: AnalyticsFilter) => void;
  showStatus?: boolean;
  loading?: boolean;
}

export function AnalyticsFilterBar({
  value,
  onChange,
  showStatus = true,
  loading = false,
}: Props) {
  const isCustom = Boolean(value.from && value.to);

  function patch(next: Partial<AnalyticsFilter>) {
    onChange({ ...value, page: 1, ...next });
  }

  const activeFilterCount = [isCustom, value.groupBy, (value.status?.length ?? 0) > 0].filter(Boolean).length;
  return (
    <DashboardFilterBar
      activeFilterCount={activeFilterCount}
      drawerTitle="Filter analitik"
      filters={[
        <div key="preset"><div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Periode</div><Segmented block options={PRESET_OPTIONS} value={isCustom ? undefined : value.preset ?? "all"} onChange={(preset) => patch({ preset: preset as AnalyticsPreset, from: undefined, to: undefined })} disabled={loading} /></div>,
        <div key="range"><div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Rentang tanggal</div><DatePicker.RangePicker className="w-full" value={isCustom ? [dayjs(value.from), dayjs(value.to)] : null} onChange={(dates) => { if (!dates || !dates[0] || !dates[1]) { patch({ from: undefined, to: undefined }); return; } patch({ from: dates[0].format("YYYY-MM-DD"), to: dates[1].format("YYYY-MM-DD"), preset: undefined }); }} allowEmpty={[true, true]} format="YYYY-MM-DD" disabled={loading} /></div>,
        <div key="groupBy"><div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Granularitas tren</div><Select className="w-full" placeholder="Pilih granularitas" value={value.groupBy} options={GRANULARITY_OPTIONS} onChange={(groupBy) => patch({ groupBy: groupBy as AnalyticsGranularity | undefined })} allowClear disabled={loading} /></div>,
        ...(showStatus ? [<div key="status"><div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Status pesanan</div><Select className="w-full" mode="multiple" placeholder="Semua status pesanan" value={value.status ?? []} options={STATUS_OPTIONS} onChange={(status) => patch({ status: status as OrderStatus[] })} allowClear maxTagCount="responsive" disabled={loading} /></div>] : []),
      ]}
      note="Semua periode dan tanggal mengikuti WIB. Metrik, tren, dan tabel memakai filter yang sama."
      onReset={() => patch({ preset: "all", from: undefined, to: undefined, groupBy: undefined, status: [], paymentStatus: undefined })}
    />
  );
}
