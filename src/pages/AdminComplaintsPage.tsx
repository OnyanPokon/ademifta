import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Alert, App, Badge, Button, Select, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { FileImageOutlined, ReloadOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import {
  getAdminComplaints,
  type Complaint,
  type ComplaintCategory,
  type ComplaintFilter,
  type ComplaintStatus,
} from "../api/complaints";
import { getErrorMessage } from "../api/client";
import { DashboardFilterBar } from "../components/dashboard/DashboardFilterBar";
import { DashboardPageHeader, DashboardTableCard } from "../components/dashboard/ui";
import { statusColor, statusLabel } from "../components/orders/orderStatus";
import { useAuth } from "../contexts/AuthContext";
import { formatDateTime } from "../utils/format";

const { Text } = Typography;

const CATEGORY_LABELS: Record<ComplaintCategory, string> = {
  BARANG_TIDAK_DITERIMA: "Barang tidak diterima",
  BARANG_RUSAK: "Barang rusak",
  LAINNYA: "Lainnya",
};

const CATEGORY_STYLES: Record<ComplaintCategory, CSSProperties> = {
  BARANG_TIDAK_DITERIMA: { backgroundColor: "#E8F1FF", color: "#0B5ED7", borderColor: "#0B5ED7" },
  BARANG_RUSAK: { backgroundColor: "#FFF4D1", color: "#7A5600", borderColor: "#FFB800" },
  LAINNYA: { backgroundColor: "#F1F5F9", color: "#475569", borderColor: "#CBD5E1" },
};

type AppliedFilters = Pick<ComplaintFilter, "status" | "search">;

function ComplaintStatusBadge({ status }: { status: ComplaintStatus }) {
  const resolved = status === "RESOLVED";
  return (
    <Badge
      color={resolved ? "#2E7D32" : "#FFB800"}
      text={
        <span className="text-xs font-medium text-slate-700">
          {resolved ? "Selesai ditangani" : "Menunggu ditangani"}
        </span>
      }
    />
  );
}

export function AdminComplaintsPage() {
  const { message } = App.useApp();
  const { user } = useAuth();

  const [appliedFilters, setAppliedFilters] = useState<AppliedFilters>({});
  const [statusDraft, setStatusDraft] = useState<ComplaintStatus | undefined>(undefined);
  const [searchDraft, setSearchDraft] = useState("");
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getAdminComplaints({ status: appliedFilters.status, search: appliedFilters.search })
      .then((result) => { if (active) setComplaints(result); })
      .catch((error) => {
        if (active) {
          setComplaints([]);
          message.error(getErrorMessage(error, "Gagal memuat laporan"));
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedFilters, refreshKey, message]);

  const activeFilterCount = useMemo(
    () => (statusDraft ? 1 : 0) + (searchDraft.trim() ? 1 : 0),
    [statusDraft, searchDraft],
  );

  function applyFilters() {
    setAppliedFilters({ status: statusDraft, search: searchDraft.trim() || undefined });
  }

  function resetFilters() {
    setStatusDraft(undefined);
    setSearchDraft("");
    setAppliedFilters({});
  }

  const columns: ColumnsType<Complaint> = [
    {
      title: "Invoice",
      width: 220,
      render: (_, row) => (
        <div className="space-y-1.5">
          <Link to={`/admin/pesanan/${row.orderId}`} className="font-medium text-[#0B5ED7]">
            {row.invoiceNumber ?? row.orderId}
          </Link>
          {row.orderStatus ? (
            <Tag color={statusColor(row.orderStatus)} className="!m-0 !text-[11px]">
              {statusLabel(row.orderStatus)}
            </Tag>
          ) : null}
        </div>
      ),
    },
    {
      title: "Pembeli",
      width: 200,
      render: (_, row) => (
        <div className="space-y-0.5">
          <Text strong>{row.buyerName ?? "-"}</Text>
          {row.buyerPhone ? <Text type="secondary" className="block text-xs">{row.buyerPhone}</Text> : null}
        </div>
      ),
    },
    {
      title: "Kategori",
      width: 190,
      render: (_, row) => (
        <Tag style={CATEGORY_STYLES[row.category]} className="!m-0">
          {CATEGORY_LABELS[row.category]}
        </Tag>
      ),
    },
    {
      title: "Status",
      width: 180,
      render: (_, row) => <ComplaintStatusBadge status={row.status} />,
    },
    {
      title: "Bukti",
      width: 90,
      align: "right",
      render: (_, row) => (
        <span className="inline-flex items-center gap-1.5 text-slate-600">
          <FileImageOutlined className="text-slate-400" />
          {row.evidence.length}
        </span>
      ),
    },
    {
      title: "Waktu",
      width: 180,
      render: (_, row) => <Text type="secondary">{formatDateTime(row.createdAt)}</Text>,
    },
    {
      title: "Aksi",
      key: "action",
      width: 110,
      render: (_, row) => (
        <Link to={`/admin/komplain/${row.id}`}>
          <Button type="link" size="small" className="!px-0">
            Lihat Detail
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <DashboardPageHeader
        title="Laporan Komplain"
        description="Tinjau laporan pesanan, periksa bukti, dan catat penanganannya."
        badge={user?.role === "pimpinan" ? (
          <Tag
            className="!m-0"
            style={{ backgroundColor: "#E8F1FF", color: "#0B5ED7", borderColor: "#0B5ED7" }}
          >
            Mode baca saja
          </Tag>
        ) : undefined}
        actions={
          <Button icon={<ReloadOutlined />} onClick={() => setRefreshKey((current) => current + 1)}>
            Muat ulang
          </Button>
        }
      />

      <DashboardTableCard
        title="Daftar Laporan"
        extra={<Text type="secondary" className="text-xs">{complaints.length} laporan</Text>}
        toolbar={
          <DashboardFilterBar
            search={searchDraft}
            searchPlaceholder="Cari invoice, nama, atau deskripsi"
            onSearchChange={setSearchDraft}
            onSearch={applyFilters}
            filters={[
              <div key="status">
                <Text className="mb-2 block text-sm font-medium text-slate-700">Status laporan</Text>
                <Select
                  allowClear
                  placeholder="Semua status"
                  value={statusDraft ?? null}
                  onChange={(value: ComplaintStatus | null) => setStatusDraft(value ?? undefined)}
                  options={[
                    { value: "OPEN", label: "Menunggu ditangani" },
                    { value: "RESOLVED", label: "Selesai ditangani" },
                  ]}
                  className="w-full"
                />
              </div>,
            ]}
            activeFilterCount={activeFilterCount}
            resultLabel={`${complaints.length} laporan ditemukan`}
            note="Pencarian mencakup nomor invoice, nama pembeli, dan deskripsi laporan."
            onReset={resetFilters}
            onApply={applyFilters}
            drawerTitle="Filter Laporan"
            action={
              <Button onClick={resetFilters} disabled={activeFilterCount === 0}>
                Hapus filter
              </Button>
            }
          />
        }
        tableProps={{
          rowKey: "id",
          columns,
          dataSource: complaints,
          loading,
          scroll: { x: 1100 },
          pagination: { pageSize: 10, showSizeChanger: true },
          locale: { emptyText: "Belum ada laporan pada filter ini" },
        }}
      />
    </div>
  );
}
