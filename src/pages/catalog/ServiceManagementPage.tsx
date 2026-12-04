import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  App,
  Button,
  Image,
  Popconfirm,
  Select,
  Space,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  OrderedListOutlined,
  PlusOutlined,
  StarOutlined,
  StopOutlined,
} from "@ant-design/icons";
import type { Category } from "../../api/catalog";
import type { Service, ServiceStatus } from "../../api/service";
import { getCategories } from "../../api/catalogApi";
import { getAdminServices, updateService } from "../../api/serviceApi";
import {
  SORT_OPTIONS,
  STATUS_OPTIONS,
  serviceToPayload,
  statusColor,
  statusLabel,
} from "../../api/catalogAdmin";
import { getErrorMessage } from "../../api/client";
import { formatCompactRupiah } from "../../utils/format";
import { CatalogManagementShell } from "../../components/catalog/admin/CatalogManagementShell";
import { DashboardTableCard } from "../../components/dashboard/DashboardTableCard";
import { DashboardFilterBar } from "../../components/dashboard/DashboardFilterBar";

const { Text } = Typography;

type StatusFilter = ServiceStatus | "all";

function modeLabel(service: Service) {
  const modes: string[] = [];
  if (service.hourlyEnabled) modes.push("Per jam");
  if (service.dailyEnabled) modes.push("Per hari");
  return modes.join(" · ") || "-";
}

export function ServiceManagementPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [items, setItems] = useState<Service[]>([]);
  const [summary, setSummary] = useState<Service[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [featured, setFeatured] = useState<"all" | "yes">("all");
  const [sort, setSort] = useState("terbaru");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);


  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, categoryId, featured, sort]);

  async function load() {
    setLoading(true);
    try {
      const [result, overview] = await Promise.all([
        getAdminServices({
          page,
          pageSize,
          q: debouncedSearch || undefined,
          status,
          categoryId,
          featured: featured === "yes" ? true : undefined,
          sort,
        }),
        getAdminServices({ page: 1, pageSize: 48, status: "all", sort: "terbaru" }),
      ]);
      setItems(result.items);
      setTotal(result.total);
      setSummary(overview.items);
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal memuat jasa"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, status, categoryId, featured, sort, page, pageSize]);

  useEffect(() => {
    void getCategories("SERVICE")
      .then(setCategories)
      .catch((error) => message.error(getErrorMessage(error, "Gagal memuat kategori jasa")));
  }, [message]);

  const categoryOptions = useMemo(
    () => categories.map((category) => ({ value: category.id, label: category.name })),
    [categories],
  );

  const stats = useMemo(() => ({
    total,
    active: summary.filter((item) => item.status === "active").length,
    featured: summary.filter((item) => item.isFeatured).length,
    units: summary.filter((item) => item.status === "active").reduce((sum, item) => sum + item.unitCount, 0),
  }), [summary, total]);

  async function changeStatus(service: Service, next: ServiceStatus) {
    try {
      await updateService(service.id, serviceToPayload(service, { status: next }));
      message.success(`Jasa ${statusLabel(next).toLowerCase()}`);
      await load();
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal mengubah status jasa"));
    }
  }

  async function toggleFeatured(service: Service) {
    try {
      await updateService(service.id, serviceToPayload(service, { isFeatured: !service.isFeatured }));
      message.success(service.isFeatured ? "Unggulan dimatikan" : "Unggulan diaktifkan");
      await load();
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal mengubah unggulan"));
    }
  }

  function openCreate() {
    navigate("/admin/jasa/tambah");
  }

  function openEdit(service: Service) {
    navigate(`/admin/jasa/${service.id}/edit`);
  }

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setCategoryId(undefined);
    setFeatured("all");
    setSort("terbaru");
  }

  const activeFilterCount = [
    status !== "all",
    Boolean(categoryId),
    featured !== "all",
    sort !== "terbaru",
  ].filter(Boolean).length;

  const columns: ColumnsType<Service> = [
    {
      title: "Jasa",
      dataIndex: "name",
      key: "name",
      width: 280,
      render: (_, service) => (
        <div className="flex items-center gap-3">
          <Image
            src={service.images.find((image) => image.isPrimary)?.imageUrl ?? service.images[0]?.imageUrl}
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 object-cover"
          />
          <div className="min-w-0">
            <div className="truncate font-semibold text-slate-900">{service.name}</div>
            <Text className="block truncate text-xs text-slate-500">
              {service.categoryName} · {modeLabel(service)}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: "Tarif",
      dataIndex: "effectivePriceMin",
      key: "tarif",
      width: 150,
      sorter: (a, b) => a.effectivePriceMin - b.effectivePriceMin,
      render: (_, service) => (
        <div className="min-w-0">
          <div className="font-semibold text-slate-900">{formatCompactRupiah(service.effectivePriceMin)}</div>
          {service.effectivePriceMax > service.effectivePriceMin ? (
            <Text className="block text-xs text-slate-500">
              s/d {formatCompactRupiah(service.effectivePriceMax)}
            </Text>
          ) : null}
        </div>
      ),
    },
    {
      title: "Unit",
      dataIndex: "unitCount",
      key: "unitCount",
      width: 90,
      render: (_, service) => <Tag color="blue">{service.unitCount} unit</Tag>,
    },
    {
      title: "Terjual",
      dataIndex: "soldQty",
      key: "soldQty",
      width: 100,
      render: (value: number) => <Text className="text-slate-500">{value}</Text>,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (_, service) => (
        <Tag color={statusColor(service.status)}>{statusLabel(service.status)}</Tag>
      ),
    },
    {
      title: "Unggulan",
      dataIndex: "isFeatured",
      key: "isFeatured",
      width: 110,
      render: (_, service) =>
        service.isFeatured ? <Tag color="gold"><StarOutlined /> Unggulan</Tag> : <Text className="text-slate-500">-</Text>,
    },
    {
      title: "Aksi",
      key: "actions",
      width: 200,
      fixed: "right",
      render: (_, service) => {
        const isActive = service.status === "active";
        return (
          <Space size={4}>
            <Tooltip title="Lihat Pesanan">
              <Button
                size="small"
                type="text"
                icon={<OrderedListOutlined />}
                onClick={() => navigate(`/admin/pesanan?serviceId=${service.id}`)}
                aria-label="Lihat pesanan jasa"
              />
            </Tooltip>
            <Tooltip title="Edit">
              <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(service)} aria-label="Edit jasa" />
            </Tooltip>
            <Tooltip title={isActive ? "Nonaktifkan" : "Aktifkan"}>
              <Button
                size="small"
                type="text"
                icon={isActive ? <StopOutlined /> : <CheckCircleOutlined />}
                onClick={() => void changeStatus(service, isActive ? "inactive" : "active")}
                aria-label={isActive ? "Nonaktifkan jasa" : "Aktifkan jasa"}
              />
            </Tooltip>
            <Tooltip title={service.isFeatured ? "Hapus unggulan" : "Jadikan unggulan"}>
              <Button
                size="small"
                type="text"
                icon={<StarOutlined />}
                className={service.isFeatured ? "text-amber-500" : undefined}
                onClick={() => void toggleFeatured(service)}
                aria-label={service.isFeatured ? "Hapus unggulan" : "Jadikan unggulan"}
              />
            </Tooltip>
            <Popconfirm
              title="Arsipkan jasa?"
              description="Jasa tidak tampil di katalog dan tidak dapat dipesan."
              onConfirm={() => void changeStatus(service, "archived")}
            >
              <Tooltip title="Arsipkan">
                <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label="Arsipkan jasa" />
              </Tooltip>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  return (
    <CatalogManagementShell
      title="Manajemen Jasa"
      description="Kelola jasa sewa BUMDes: tarif, unit, jadwal, syarat, DP, dan foto."
      action={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Tambah jasa
        </Button>
      }
      stats={[
        { label: "Total jasa", value: stats.total, hint: "seluruh katalog" },
        { label: "Aktif", value: stats.active, hint: "dari 48 terbaru" },
        { label: "Unggulan", value: stats.featured, hint: "dari 48 terbaru" },
        { label: "Unit aktif", value: stats.units, hint: "siap dipesan" },
      ]}
    >
      <DashboardTableCard
        title="Daftar jasa"
        toolbar={
          <DashboardFilterBar
            search={search}
            searchPlaceholder="Cari nama jasa atau kategori"
            onSearchChange={setSearch}
            activeFilterCount={activeFilterCount}
            resultLabel={`Menampilkan ${items.length} dari ${total} jasa`}
            filters={[
              <div key="status"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Status</Text><Select className="w-full" value={status} onChange={setStatus} options={[{ value: "all", label: "Semua status" }, ...STATUS_OPTIONS.map((o) => ({ ...o }))]} /></div>,
              <div key="category"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Kategori</Text><Select className="w-full" allowClear value={categoryId} onChange={setCategoryId} placeholder="Semua kategori" options={categoryOptions} /></div>,
              <div key="featured"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Unggulan</Text><Select className="w-full" value={featured} onChange={setFeatured} options={[{ value: "all", label: "Semua jasa" }, { value: "yes", label: "Unggulan saja" }]} /></div>,
              <div key="sort"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Urutkan</Text><Select className="w-full" value={sort} onChange={setSort} options={SORT_OPTIONS.map((o) => ({ ...o }))} /></div>,
            ]}
            onReset={resetFilters}
          />
        }
        tableProps={{
          rowKey: "id",
          columns,
          dataSource: items,
          loading,
          scroll: { x: 1100 },
          pagination: {
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: ["10", "20", "48"],
            showTotal: (t, range) => `${range[0]}-${range[1]} dari ${t} jasa`,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setPageSize(nextSize);
            },
          },
          locale: { emptyText: "Belum ada jasa yang cocok" },
        }}
      />
    </CatalogManagementShell>
  );
}
