import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Alert,
  App,
  Button,
  Divider,
  Form,
  Image,
  Input,
  Popconfirm,
  Select,
  Space,
  Switch,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  Upload,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SaveOutlined, UploadOutlined } from "@ant-design/icons";
import {
  createBanner,
  deleteBanner,
  getAllBanners,
  getLandingContent,
  getProfile,
  reorderBanners,
  updateBanner,
  updateLandingContent,
  updateProfile,
  uploadFile,
} from "../api/siteApi";
import type { Banner, KeunggulanItem } from "../api/site";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../contexts/AuthContext";
import { CatalogManagementShell } from "../components/catalog/admin/CatalogManagementShell";
import { DashboardTableCard } from "../components/dashboard/DashboardTableCard";

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

const LEGACY_TAB_ROUTES: Record<string, string> = {
  categories: "/admin/kategori",
  products: "/admin/produk",
  services: "/admin/jasa",
};

function SectionCard({ title, description, children, extra }: { title: string; description?: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div className="min-w-0">
          <h2 className="!m-0 text-[15px] font-semibold !leading-[1.2] text-slate-900">{title}</h2>
          {description ? <p className="!mt-[2px] !mb-0 text-sm !leading-[1.3] text-slate-500">{description}</p> : null}
        </div>
        {extra}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

function ProfileTab({ readOnly }: { readOnly: boolean }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState<{ key: string; url: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const p = await getProfile();
        form.setFieldsValue(p);
        if (p.logoKey && p.logoUrl) setLogo({ key: p.logoKey, url: p.logoUrl });
      } catch (err) {
        message.error(getErrorMessage(err, "Gagal memuat profil"));
      } finally {
        setLoading(false);
      }
    })();
  }, [form, message]);

  async function onUpload(file: File) {
    if (readOnly) return false;
    try {
      const uploaded = await uploadFile(file);
      setLogo(uploaded);
      form.setFieldsValue({ logoKey: uploaded.key, logoUrl: uploaded.url });
      message.success("Logo diunggah");
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal mengunggah logo"));
    }
    return false;
  }

  async function onFinish(values: any) {
    if (readOnly) return;
    setSaving(true);
    try {
      const saved = await updateProfile({
        name: values.name, description: values.description, address: values.address, contactWa: values.contactWa, pickupHours: values.pickupHours,
        logoKey: logo?.key ?? values.logoKey ?? null, logoUrl: logo?.url ?? values.logoUrl ?? null,
      });
      form.setFieldsValue(saved);
      message.success("Profil BUMDes disimpan");
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal menyimpan profil"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Form form={form} layout="vertical" onFinish={onFinish} disabled={readOnly} className="[&_.ant-form-item]:mb-4 [&_.ant-form-item-label]:pb-1">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <SectionCard title="Identitas BUMDes" description="Informasi utama yang tampil di landing dan dokumen.">
            {loading ? <Text type="secondary">Memuat profil...</Text> : (
              <>
                <Form.Item name="name" label="Nama BUMDes" rules={[{ required: true, message: "Wajib diisi" }]} className="!mb-4">
                  <Input size="large" placeholder="Nama BUMDes" />
                </Form.Item>
                <Form.Item name="description" label="Deskripsi singkat" rules={[{ required: true, message: "Wajib diisi" }]} className="!mb-0">
                  <TextArea rows={4} placeholder="Deskripsi singkat BUMDes" />
                </Form.Item>
              </>
            )}
          </SectionCard>
          <SectionCard title="Kontak & Layanan" description="Alamat, kontak, dan jam operasional untuk pembeli.">
            <Form.Item name="address" label="Alamat lokasi layanan" rules={[{ required: true, message: "Wajib diisi" }]} className="!mb-4">
              <TextArea rows={2} placeholder="Alamat lengkap lokasi layanan BUMDes" />
            </Form.Item>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Form.Item name="contactWa" label="Nomor kontak/WA" rules={[{ required: true, message: "Wajib diisi" }]} className="!mb-0">
                <Input placeholder="Contoh: 081234567890" />
              </Form.Item>
              <Form.Item name="pickupHours" label="Jam operasional" rules={[{ required: true, message: "Wajib diisi" }]} className="!mb-0">
                <Input placeholder="Senin-Jumat 08.00-16.00 WIB" />
              </Form.Item>
            </div>
          </SectionCard>
        </div>
        <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Logo" description="Digunakan di navbar, footer, dan PDF.">
            <div className="space-y-3">
              <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60">
                {logo?.url ? <Image src={logo.url} alt="Logo" width={140} classNames={{ image: "max-h-32 object-contain" }} /> : <img src="/illustration/logo.png" alt="Logo bawaan aplikasi" className="max-h-32 max-w-[140px] object-contain" />}
              </div>
              <div className="flex gap-2">
                <Upload beforeUpload={onUpload} showUploadList={false} accept="image/*" maxCount={1} disabled={readOnly}>
                  <Button icon={<UploadOutlined />} disabled={readOnly}>Unggah</Button>
                </Upload>
                {logo ? <Button danger disabled={readOnly} onClick={() => { setLogo(null); form.setFieldsValue({ logoKey: null, logoUrl: null }); }}>Hapus</Button> : null}
              </div>
            </div>
          </SectionCard>
          {!readOnly ? (
            <SectionCard title="Simpan" description="Perubahan tampil di landing setelah disimpan.">
              <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving} block>Simpan Profil</Button>
            </SectionCard>
          ) : null}
        </aside>
      </div>
      <Form.Item name="logoKey" hidden><Input /></Form.Item>
      <Form.Item name="logoUrl" hidden><Input /></Form.Item>
    </Form>
  );
}

function BannerFormFields({ form, image, setImage, readOnly }: { form: any; image: { key: string; url: string } | null; setImage: (v: { key: string; url: string } | null) => void; readOnly: boolean }) {
  const { message } = App.useApp();
  async function onUpload(file: File) {
    if (readOnly) return false;
    try {
      const uploaded = await uploadFile(file);
      setImage(uploaded);
      form.setFieldsValue({ imageKey: uploaded.key, imageUrl: uploaded.url });
      message.success("Gambar banner diunggah");
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal mengunggah gambar"));
    }
    return false;
  }
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div>
        <Form.Item label="Gambar banner" required className="!mb-0">
          <div className="space-y-2">
            <div className="flex aspect-[16/9] items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-200 bg-slate-50/60">
              {image?.url ? <Image src={image.url} alt="Banner" width="100%" height="100%" className="h-full w-full object-cover" rootClassName="block h-full w-full" /> : <Text type="secondary">Belum ada gambar</Text>}
            </div>
            <Upload beforeUpload={onUpload} showUploadList={false} accept="image/*" maxCount={1} disabled={readOnly}>
              <Button icon={<UploadOutlined />} disabled={readOnly} block>Unggah gambar</Button>
            </Upload>
          </div>
        </Form.Item>
        <Form.Item name="imageKey" hidden rules={[{ required: true, message: "Gambar wajib diunggah" }]}><Input /></Form.Item>
        <Form.Item name="imageUrl" hidden rules={[{ required: true, message: "Gambar wajib diunggah" }]}><Input /></Form.Item>
      </div>
      <div>
        <Form.Item name="title" label="Judul (opsional)" className="!mb-4"><Input placeholder="Judul banner" /></Form.Item>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Form.Item name="linkType" label="Tipe tautan" className="!mb-4">
            <Select allowClear placeholder="Pilih tipe" options={[{ value: "produk", label: "Produk" }, { value: "jasa", label: "Jasa" }, { value: "kategori", label: "Kategori" }, { value: "halaman", label: "Halaman" }, { value: "url", label: "URL" }]} />
          </Form.Item>
          <Form.Item name="linkValue" label="Tujuan tautan" className="!mb-4"><Input placeholder="/promo atau id/slug" /></Form.Item>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
          <div><div className="text-sm font-medium text-slate-800">Banner aktif</div><Text className="text-xs text-slate-500">Tampilkan di carousel landing.</Text></div>
          <Form.Item name="isActive" valuePropName="checked" noStyle><Switch /></Form.Item>
        </div>
      </div>
    </div>
  );
}

function BannersTab({ readOnly }: { readOnly: boolean }) {
  const { message } = App.useApp();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [creating, setCreating] = useState(false);
  const [form] = Form.useForm();
  const [image, setImage] = useState<{ key: string; url: string } | null>(null);

  async function load() {
    setLoading(true);
    try {
      const data = await getAllBanners();
      setBanners(data);
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal memuat banner"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setCreating(true);
    setEditing(null);
    setImage(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true, sortOrder: banners.length });
  }

  function openEdit(b: Banner) {
    setEditing(b);
    setCreating(false);
    setImage({ key: b.imageKey, url: b.imageUrl });
    form.setFieldsValue({ ...b });
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
    setImage(null);
    form.resetFields();
  }

  async function onSave(values: any) {
    if (readOnly) return;
    if (!image?.key || !image?.url) {
      message.error("Gambar banner wajib diunggah");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateBanner(editing.id, {
          title: values.title ?? null,
          imageKey: image.key,
          imageUrl: image.url,
          linkType: values.linkType ?? null,
          linkValue: values.linkValue ?? null,
          isActive: !!values.isActive,
          sortOrder: Number(values.sortOrder ?? 0),
        });
        message.success("Banner diperbarui");
      } else {
        await createBanner({
          title: values.title ?? null,
          imageKey: image.key,
          imageUrl: image.url,
          linkType: values.linkType ?? null,
          linkValue: values.linkValue ?? null,
          isActive: values.isActive ?? true,
          sortOrder: Number(values.sortOrder ?? 0),
        });
        message.success("Banner ditambahkan");
      }
      closeForm();
      await load();
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal menyimpan banner"));
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: string) {
    if (readOnly) return;
    try {
      await deleteBanner(id);
      message.success("Banner dihapus");
      await load();
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal menghapus banner"));
    }
  }

  async function move(index: number, dir: -1 | 1) {
    if (readOnly) return;
    const next = [...banners];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setBanners(next);
    try {
      await reorderBanners(next.map((b) => b.id));
      await load();
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal mengubah urutan"));
      await load();
    }
  }

  const columns: ColumnsType<Banner> = [
    {
      title: "Banner",
      key: "banner",
      render: (_, b) => (
        <div className="flex items-center gap-3">
          <Image src={b.imageUrl} width={96} height={56} className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 object-cover" />
          <div className="min-w-0">
            <div className="truncate font-semibold text-slate-900">{b.title || "Tanpa judul"}</div>
            <Text className="block truncate text-xs text-slate-500">{b.linkType ? `${b.linkType}: ${b.linkValue || "-"}` : "Tanpa tautan"}</Text>
          </div>
        </div>
      ),
    },
    { title: "Status", dataIndex: "isActive", width: 110, render: (v: boolean) => v ? <Tag color="green">Aktif</Tag> : <Tag>Nonaktif</Tag> },
    { title: "Urutan", dataIndex: "sortOrder", width: 90 },
    {
      title: "Aksi",
      width: 180,
      fixed: "right",
      render: (_, r, idx) => (
        <Space size={4}>
          <Tooltip title={readOnly ? "Lihat" : "Edit"}><Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(r)} aria-label="Edit banner" /></Tooltip>
          <Tooltip title="Naik"><Button size="small" type="text" icon={<ArrowUpOutlined />} onClick={() => move(idx, -1)} disabled={readOnly || idx === 0} aria-label="Naikkan banner" /></Tooltip>
          <Tooltip title="Turun"><Button size="small" type="text" icon={<ArrowDownOutlined />} onClick={() => move(idx, 1)} disabled={readOnly || idx === banners.length - 1} aria-label="Turunkan banner" /></Tooltip>
          <Popconfirm title="Hapus banner ini?" onConfirm={() => onDelete(r.id)} disabled={readOnly}>
            <Tooltip title="Hapus"><Button size="small" type="text" danger icon={<DeleteOutlined />} disabled={readOnly} aria-label="Hapus banner" /></Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {(creating || editing) && (
        <SectionCard title={editing ? "Edit Banner" : "Tambah Banner"} description="Gambar, tautan, dan status penayangan banner.">
          <Form form={form} layout="vertical" onFinish={onSave} disabled={readOnly} className="[&_.ant-form-item]:mb-4 [&_.ant-form-item-label]:pb-1">
            <BannerFormFields form={form} image={image} setImage={setImage} readOnly={readOnly} />
            <div className="mt-4 flex gap-2">
              {!readOnly ? <Button type="primary" htmlType="submit" loading={saving} icon={<SaveOutlined />}>Simpan</Button> : null}
              <Button onClick={closeForm}>{readOnly ? "Tutup" : "Batal"}</Button>
            </div>
          </Form>
        </SectionCard>
      )}
      <DashboardTableCard
        title="Daftar banner"
        extra={!readOnly ? <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tambah banner</Button> : <Tag color="blue">Baca saja</Tag>}
        tableProps={{ rowKey: "id", loading, columns, dataSource: banners, pagination: false, scroll: { x: 760 }, locale: { emptyText: "Belum ada banner" } }}
      />
    </div>
  );
}

function ContentTab({ readOnly }: { readOnly: boolean }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await getLandingContent();
        form.setFieldsValue({
          keunggulan: data.content.keunggulan ?? [],
          footerNote: data.content.footerNote ?? "",
        });
      } catch (err) {
        message.error(getErrorMessage(err, "Gagal memuat konten landing"));
      } finally {
        setLoading(false);
      }
    })();
  }, [form, message]);

  async function onFinish(values: { keunggulan: KeunggulanItem[]; footerNote: string }) {
    if (readOnly) return;
    setSaving(true);
    try {
      await updateLandingContent({
        keunggulan: (values.keunggulan || []).filter((k) => k && k.title && k.description),
        footerNote: values.footerNote || "",
      });
      message.success("Konten landing disimpan");
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal menyimpan konten"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Form form={form} layout="vertical" onFinish={onFinish} disabled={readOnly} className="[&_.ant-form-item]:mb-4 [&_.ant-form-item-label]:pb-1">
      <div className="space-y-4">
        <Alert type="info" showIcon message="Lokasi, jam layanan, dan kontak diambil dari Profil BUMDes." />
        <SectionCard title="Keunggulan BUMDes" description="Poin nilai yang ditampilkan di landing page.">
          {loading ? <Text type="secondary">Memuat konten...</Text> : (
            <Form.List name="keunggulan">
              {(fields, { add, remove }) => (
                <div className="space-y-3">
                  {fields.map((field, idx) => (
                    <div key={field.key} className="rounded-lg border border-slate-200 bg-slate-50/40 p-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <Text strong className="text-sm text-slate-700">Keunggulan {idx + 1}</Text>
                        {!readOnly ? <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => remove(field.name)}>Hapus</Button> : null}
                      </div>
                      <Form.Item {...field} name={[field.name, "title"]} label="Judul" rules={[{ required: true, message: "Wajib diisi" }]} className="!mb-3">
                        <Input placeholder="Judul keunggulan" />
                      </Form.Item>
                      <Form.Item {...field} name={[field.name, "description"]} label="Deskripsi" rules={[{ required: true, message: "Wajib diisi" }]} className="!mb-0">
                        <TextArea rows={2} placeholder="Deskripsi keunggulan" />
                      </Form.Item>
                    </div>
                  ))}
                  {!readOnly ? <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({ title: "", description: "" })}>Tambah keunggulan</Button> : null}
                </div>
              )}
            </Form.List>
          )}
        </SectionCard>
        <SectionCard title="Catatan Footer" description="Teks tambahan opsional di footer landing page.">
          <Form.Item name="footerNote" label="Catatan footer" className="!mb-0">
            <TextArea rows={3} placeholder="Teks tambahan untuk footer landing (opsional)" />
          </Form.Item>
        </SectionCard>
        {!readOnly ? <div className="flex justify-end"><Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving}>Simpan Konten</Button></div> : null}
      </div>
    </Form>
  );
}

export function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const activeKey = requestedTab && !LEGACY_TAB_ROUTES[requestedTab] ? requestedTab : "profile";
  const readOnly = user?.role === "pimpinan";

  useEffect(() => {
    if (requestedTab && LEGACY_TAB_ROUTES[requestedTab]) {
      navigate(LEGACY_TAB_ROUTES[requestedTab], { replace: true });
    }
  }, [navigate, requestedTab]);

  const items = useMemo(() => [
    { key: "profile", label: "Profil BUMDes", children: <ProfileTab readOnly={readOnly} /> },
    { key: "banners", label: "Banner Carousel", children: <BannersTab readOnly={readOnly} /> },
    { key: "content", label: "Konten Landing", children: <ContentTab readOnly={readOnly} /> },
  ], [readOnly]);

  return (
    <CatalogManagementShell
      title="Kelola Situs"
      description="Kelola profil BUMDes, banner carousel, dan konten landing page."
      stats={[
        { label: "Profil", value: "BUMDes", hint: "identitas & kontak" },
        { label: "Banner", value: "Carousel", hint: "promosi landing" },
        { label: "Konten", value: "Landing", hint: "keunggulan & footer" },
      ]}
    >
      {readOnly ? <Alert type="info" showIcon className="mb-4" message="Mode baca saja (Pimpinan)" description="Anda dapat melihat data, namun tidak dapat melakukan perubahan." /> : null}
      <Tabs activeKey={activeKey} onChange={(key) => setSearchParams({ tab: key })} items={items} />
    </CatalogManagementShell>
  );
}
