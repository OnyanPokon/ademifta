import { useEffect, useMemo, useState } from "react";
import { App, Button, Popconfirm, Select, Space, Tag, Tooltip, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import type { Category, CategoryKind } from "../../api/catalog";
import { CATEGORY_KIND_META } from "../../api/catalog";
import { deleteCategory, getCategories } from "../../api/catalogApi";
import { getErrorMessage } from "../../api/client";
import { formatDate } from "../../utils/format";
import { CatalogManagementShell } from "../../components/catalog/admin/CatalogManagementShell";
import { CatalogToolbar } from "../../components/catalog/admin/CatalogToolbar";
import { CategoryFormModal } from "../../components/catalog/admin/CategoryFormModal";
import { DashboardTableCard } from "../../components/dashboard/DashboardTableCard";

const { Text } = Typography;

const KIND_OPTIONS = [
  { value: "all", label: "Semua jenis" },
  { value: "PRODUCT", label: "Produk" },
  { value: "SERVICE", label: "Jasa" },
  { value: "BOTH", label: "Produk & Jasa" },
];

export function CategoryManagementPage() {
  const { message } = App.useApp();
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<CategoryKind | "all">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  async function load() {
    setLoading(true);
    try {
      setItems(await getCategories());
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal memuat kategori"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchKind = kind === "all" || item.kind === kind;
      const matchQuery = !query || item.name.toLowerCase().includes(query);
      return matchKind && matchQuery;
    });
  }, [items, kind, search]);

  const stats = useMemo(() => ({
    total: items.length,
    product: items.filter((item) => item.kind === "PRODUCT").length,
    service: items.filter((item) => item.kind === "SERVICE").length,
    both: items.filter((item) => item.kind === "BOTH").length,
  }), [items]);

  async function handleDelete(category: Category) {
    try {
      await deleteCategory(category.id);
      message.success("Kategori dihapus");
      await load();
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal menghapus kategori"));
    }
  }

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setModalOpen(true);
  }

  const columns: ColumnsType<Category> = [
    {
      title: "Nama kategori",
      dataIndex: "name",
      key: "name",
      render: (_, category) => (
        <div className="min-w-0">
          <div className="truncate font-semibold text-slate-900">{category.name}</div>
          <Text className="block text-xs text-slate-500">
            Dibuat {formatDate(category.createdAt)}
          </Text>
        </div>
      ),
    },
    {
      title: "Jenis",
      dataIndex: "kind",
      key: "kind",
      width: 180,
      render: (_, category) => {
        const meta = CATEGORY_KIND_META[category.kind];
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: "Aksi",
      key: "actions",
      width: 160,
      fixed: "right",
      render: (_, category) => (
        <Space size={4}>
          <Tooltip title="Edit">
            <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(category)} aria-label="Edit kategori" />
          </Tooltip>
          <Popconfirm
            title="Hapus kategori?"
            description="Kategori yang masih dipakai produk/jasa tidak dapat dihapus."
            onConfirm={() => void handleDelete(category)}
          >
            <Tooltip title="Hapus">
              <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label="Hapus kategori" />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <CatalogManagementShell
      title="Manajemen Kategori"
      description="Susun kategori produk dan jasa agar katalog BUMDes mudah dipahami pembeli. Kategori yang sedang digunakan tidak bisa dihapus."
      action={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Tambah kategori
        </Button>
      }
      stats={[
        { label: "Total kategori", value: stats.total, hint: "seluruh kategori" },
        { label: "Produk", value: stats.product, hint: "khusus barang" },
        { label: "Jasa", value: stats.service, hint: "khusus jasa" },
        { label: "Produk & jasa", value: stats.both, hint: "kategori bersama" },
      ]}
    >
      <DashboardTableCard
        title="Daftar kategori"
        toolbar={
          <CatalogToolbar
            search={search}
            placeholder="Cari nama kategori"
            onSearchChange={setSearch}
            onReset={() => { setSearch(""); setKind("all"); }}
            activeFilterCount={kind !== "all" ? 1 : 0}
            resultLabel={`Menampilkan ${visibleItems.length} dari ${items.length} kategori`}
            filters={[
              <div key="kind"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Jenis</Text><Select className="w-full" value={kind} onChange={setKind} options={KIND_OPTIONS} /></div>,
            ]}
          />
        }
        tableProps={{
          rowKey: "id",
          columns,
          dataSource: visibleItems,
          loading,
          pagination: { pageSize: 10, showSizeChanger: false },
          locale: { emptyText: "Belum ada kategori yang cocok" },
        }}
      />

      <CategoryFormModal
        open={modalOpen}
        category={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => void load()}
      />
    </CatalogManagementShell>
  );
}
