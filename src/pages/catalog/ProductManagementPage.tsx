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
import type { Category, Product, ProductStatus } from "../../api/catalog";
import { getCategories, getAdminProducts, updateProduct } from "../../api/catalogApi";
import {
  productToPayload,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  statusColor,
  statusLabel,
} from "../../api/catalogAdmin";
import { getErrorMessage } from "../../api/client";
import { formatRupiah } from "../../utils/format";
import { CatalogManagementShell } from "../../components/catalog/admin/CatalogManagementShell";
import { DashboardTableCard } from "../../components/dashboard/DashboardTableCard";
import { DashboardFilterBar } from "../../components/dashboard/DashboardFilterBar";

const { Text } = Typography;

type StatusFilter = ProductStatus | "all";

export function ProductManagementPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [items, setItems] = useState<Product[]>([]);
  const [summary, setSummary] = useState<Product[]>([]);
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
        getAdminProducts({
          page,
          pageSize,
          q: debouncedSearch || undefined,
          status,
          categoryId,
          featured: featured === "yes" ? true : undefined,
          sort,
        }),
        getAdminProducts({ page: 1, pageSize: 48, status: "all", sort: "terbaru" }),
      ]);
      setItems(result.items);
      setTotal(result.total);
      setSummary(overview.items);
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal memuat produk"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, status, categoryId, featured, sort, page, pageSize]);

  useEffect(() => {
    void getCategories("PRODUCT")
      .then(setCategories)
      .catch((error) => message.error(getErrorMessage(error, "Gagal memuat kategori produk")));
  }, [message]);

  const categoryOptions = useMemo(
    () => categories.map((category) => ({ value: category.id, label: category.name })),
    [categories],
  );

  const stats = useMemo(() => ({
    total,
    active: summary.filter((item) => item.status === "active").length,
    featured: summary.filter((item) => item.isFeatured).length,
    lowStock: summary.filter((item) => item.totalStock <= 5 && item.status === "active").length,
  }), [summary, total]);

  async function changeStatus(product: Product, next: ProductStatus) {
    try {
      await updateProduct(product.id, productToPayload(product, { status: next }));
      message.success(`Produk ${statusLabel(next).toLowerCase()}`);
      await load();
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal mengubah status produk"));
    }
  }

  async function toggleFeatured(product: Product) {
    try {
      await updateProduct(product.id, productToPayload(product, { isFeatured: !product.isFeatured }));
      message.success(product.isFeatured ? "Unggulan dimatikan" : "Unggulan diaktifkan");
      await load();
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal mengubah unggulan"));
    }
  }

  function openCreate() {
    navigate("/admin/produk/tambah");
  }

  function openEdit(product: Product) {
    navigate(`/admin/produk/${product.id}/edit`);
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

  const columns: ColumnsType<Product> = [
    {
      title: "Produk",
      dataIndex: "name",
      key: "name",
      width: 280,
      render: (_, product) => (
        <div className="flex items-center gap-3">
          <Image
            src={product.images.find((image) => image.isPrimary)?.imageUrl ?? product.images[0]?.imageUrl}
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 object-cover"
          />
          <div className="min-w-0">
            <div className="truncate font-semibold text-slate-900">{product.name}</div>
            <Text className="block truncate text-xs text-slate-500">
              {product.categoryName} · {product.unit || "tanpa satuan"}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: "Harga",
      dataIndex: "basePrice",
      key: "basePrice",
      width: 160,
      sorter: (a, b) => a.basePrice - b.basePrice,
      render: (_, product) => (
        <div className="min-w-0">
          <div className="font-semibold text-slate-900">
            {formatRupiah(product.effectivePriceMin)}
          </div>
          {product.effectivePriceMax > product.effectivePriceMin ? (
            <Text className="block text-xs text-slate-500">
              s/d {formatRupiah(product.effectivePriceMax)}
            </Text>
          ) : null}
        </div>
      ),
    },
    {
      title: "Stok",
      dataIndex: "totalStock",
      key: "totalStock",
      width: 110,
      render: (_, product) => (
        <Tag color={product.totalStock <= 5 ? "red" : "blue"}>{product.totalStock} pcs</Tag>
      ),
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
      render: (_, product) => (
        <Tag color={statusColor(product.status)}>{statusLabel(product.status)}</Tag>
      ),
    },
    {
      title: "Unggulan",
      dataIndex: "isFeatured",
      key: "isFeatured",
      width: 110,
      render: (_, product) =>
        product.isFeatured ? <Tag color="gold"><StarOutlined /> Unggulan</Tag> : <Text className="text-slate-500">-</Text>,
    },
    {
      title: "Aksi",
      key: "actions",
      width: 200,
      fixed: "right",
      render: (_, product) => {
        const isActive = product.status === "active";
        return (
          <Space size={4}>
            <Tooltip title="Lihat Pesanan">
              <Button
                size="small"
                type="text"
                icon={<OrderedListOutlined />}
                onClick={() => navigate(`/admin/pesanan?productId=${product.id}`)}
                aria-label="Lihat pesanan produk"
              />
            </Tooltip>
            <Tooltip title="Edit">
              <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(product)} aria-label="Edit produk" />
            </Tooltip>
            <Tooltip title={isActive ? "Nonaktifkan" : "Aktifkan"}>
              <Button
                size="small"
                type="text"
                icon={isActive ? <StopOutlined /> : <CheckCircleOutlined />}
                onClick={() => void changeStatus(product, isActive ? "inactive" : "active")}
                aria-label={isActive ? "Nonaktifkan produk" : "Aktifkan produk"}
              />
            </Tooltip>
            <Tooltip title={product.isFeatured ? "Hapus unggulan" : "Jadikan unggulan"}>
              <Button
                size="small"
                type="text"
                icon={<StarOutlined />}
                className={product.isFeatured ? "text-amber-500" : undefined}
                onClick={() => void toggleFeatured(product)}
                aria-label={product.isFeatured ? "Hapus unggulan" : "Jadikan unggulan"}
              />
            </Tooltip>
            <Popconfirm
              title="Arsipkan produk?"
              description="Produk tidak tampil di katalog dan tidak dapat dipesan."
              onConfirm={() => void changeStatus(product, "archived")}
            >
              <Tooltip title="Arsipkan">
                <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label="Arsipkan produk" />
              </Tooltip>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  return (
    <CatalogManagementShell
      title="Manajemen Produk"
      description="Satu tempat untuk mengelola katalog barang: harga, varian, stok, status, unggulan, dan foto. Perubahan langsung tercermin di katalog BUMDes."
      action={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Tambah produk
        </Button>
      }
      stats={[
        { label: "Total produk", value: stats.total, hint: "seluruh katalog" },
        { label: "Aktif", value: stats.active, hint: "dari 48 terbaru" },
        { label: "Unggulan", value: stats.featured, hint: "dari 48 terbaru" },
        { label: "Stok rendah", value: stats.lowStock, hint: "≤ 5 pcs" },
      ]}
    >
      <DashboardTableCard
        title="Daftar produk"
        toolbar={
          <DashboardFilterBar
            search={search}
            searchPlaceholder="Cari nama produk atau kategori"
            onSearchChange={setSearch}
            activeFilterCount={activeFilterCount}
            resultLabel={`Menampilkan ${items.length} dari ${total} produk`}
            filters={[
              <div key="status"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Status</Text><Select className="w-full" value={status} onChange={setStatus} options={[{ value: "all", label: "Semua status" }, ...STATUS_OPTIONS.map((option) => ({ ...option }))]} /></div>,
              <div key="category"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Kategori</Text><Select className="w-full" allowClear value={categoryId} onChange={setCategoryId} placeholder="Semua kategori" options={categoryOptions} /></div>,
              <div key="featured"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Unggulan</Text><Select className="w-full" value={featured} onChange={setFeatured} options={[{ value: "all", label: "Semua produk" }, { value: "yes", label: "Unggulan saja" }]} /></div>,
              <div key="sort"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Urutkan</Text><Select className="w-full" value={sort} onChange={setSort} options={SORT_OPTIONS.map((option) => ({ ...option }))} /></div>,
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
            showTotal: (t, range) => `${range[0]}-${range[1]} dari ${t} produk`,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setPageSize(nextSize);
            },
          },
          locale: { emptyText: "Belum ada produk yang cocok" },
        }}
      />
    </CatalogManagementShell>
  );
}
