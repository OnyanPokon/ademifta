import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  App,
  Breadcrumb,
  Button,
  Divider,
  Form,
  Image,
  Input,
  Select,
  Switch,
  Tag,
  Typography,
} from "antd";
import {
  ArrowLeftOutlined,
  CheckCircleFilled,
  DeleteOutlined,
  InboxOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import type { Category, ProductStatus } from "../../api/catalog";
import { createProduct, getAdminProduct, getCategories, updateProduct } from "../../api/catalogApi";
import type { ProductPayload } from "../../api/catalogApi";
import { toAdminImages, type AdminImageInput } from "../../api/catalogAdmin";
import { getErrorMessage } from "../../api/client";
import { formatRupiah } from "../../utils/format";
import { ImagePicker } from "../../components/catalog/admin/ImagePicker";

const { Title, Text, Paragraph } = Typography;

const STATUS_META: Record<ProductStatus, { label: string; color: string; description: string }> = {
  active: { label: "Aktif", color: "green", description: "Tampil di katalog dan dapat dibeli." },
  inactive: { label: "Nonaktif", color: "default", description: "Disembunyikan dari katalog publik." },
  archived: { label: "Arsip", color: "orange", description: "Disimpan, tidak aktif dijual." },
};

const defaultValues = {
  name: "",
  description: "",
  categoryId: undefined,
  basePrice: undefined as number | undefined,
  compareAtPrice: undefined as number | undefined,
  costPerItem: undefined as number | undefined,
  unit: "",
  sku: "",
  barcode: "",
  trackInventory: true,
  lowStockThreshold: 5,
  status: "active" as ProductStatus,
  isFeatured: false,
  hasVariants: false,
  stock: 0,
  variants: [] as Array<{ id?: string; name: string; price?: number; stock?: number }>,
};

function Section({
  title,
  description,
  children,
  extra,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  extra?: ReactNode;
}) {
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

function FieldLabel({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="flex items-center justify-between gap-2">
      <span>{children}</span>
      {hint ? <span className="text-xs font-normal text-slate-400">{hint}</span> : null}
    </span>
  );
}

export function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<AdminImageInput[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const isEdit = Boolean(id);
  const name = Form.useWatch("name", form);
  const description = Form.useWatch("description", form);
  const categoryId = Form.useWatch("categoryId", form);
  const basePrice = Form.useWatch("basePrice", form);
  const compareAtPrice = Form.useWatch("compareAtPrice", form);
  const costPerItem = Form.useWatch("costPerItem", form);
  const unit = Form.useWatch("unit", form);
  const sku = Form.useWatch("sku", form);
  const trackInventory = Form.useWatch("trackInventory", form);
  const lowStockThreshold = Form.useWatch("lowStockThreshold", form);
  const status = Form.useWatch("status", form) as ProductStatus | undefined;
  const isFeatured = Form.useWatch("isFeatured", form);
  const stock = Form.useWatch("stock", form);
  const hasVariants = Form.useWatch("hasVariants", form);
  const variants = Form.useWatch("variants", form) ?? [];

  const categoryName = useMemo(
    () => categories.find((category) => category.id === categoryId)?.name ?? "Belum dipilih",
    [categories, categoryId],
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    Promise.all([getCategories("PRODUCT"), id ? getAdminProduct(id) : Promise.resolve(null)])
      .then(([categoryList, product]) => {
        if (!active) return;
        setCategories(categoryList);
        if (product) {
          setImages(product.images.map((image) => ({
            imageKey: image.imageKey,
            imageUrl: image.imageUrl,
            isPrimary: image.isPrimary,
          })));
          form.setFieldsValue({
            ...defaultValues,
            name: product.name,
            description: product.description,
            categoryId: product.categoryId,
            basePrice: product.basePrice,
            unit: product.unit,
            status: product.status,
            isFeatured: product.isFeatured,
            hasVariants: product.hasVariants,
            stock: product.stock,
            variants: product.variants.map((variant) => ({
              id: variant.id,
              name: variant.name,
              price: variant.price,
              stock: variant.stock,
            })),
          });
        } else {
          setImages([]);
          form.setFieldsValue(defaultValues);
        }
      })
      .catch((error) => {
        if (active) setLoadError(getErrorMessage(error, "Gagal memuat data produk"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [form, id]);

  function buildPayload(values: any, statusOverride?: ProductStatus): ProductPayload {
    return {
      name: values.name,
      description: values.description ?? "",
      categoryId: values.categoryId,
      basePrice: Number(values.basePrice ?? 0),
      unit: values.unit ?? "",
      status: (statusOverride ?? values.status) as ProductStatus,
      isFeatured: !!values.isFeatured,
      hasVariants: !!values.hasVariants,
      stock: values.trackInventory === false ? 0 : Number(values.stock ?? 0),
      images: toAdminImages(images),
      variants: values.hasVariants
        ? (values.variants ?? []).map((variant: any) => ({
            ...(variant.id ? { id: variant.id } : {}),
            name: variant.name,
            price: Number(variant.price ?? 0),
            stock: values.trackInventory === false ? 0 : Number(variant.stock ?? 0),
          }))
        : [],
    };
  }

  async function submit(statusOverride?: ProductStatus) {
    try {
      const values = await form.validateFields();
      if (images.length === 0) {
        message.warning("Tambahkan minimal satu foto produk");
        return;
      }
      if (values.hasVariants) {
        const list = values.variants ?? [];
        if (list.length === 0) {
          message.warning("Tambahkan minimal satu varian");
          return;
        }
        if (list.some((variant: any) => !String(variant?.name ?? "").trim())) {
          message.warning("Lengkapi nama setiap varian");
          return;
        }
      }

      setSaving(true);
      const payload = buildPayload(values, statusOverride);
      if (id) {
        await updateProduct(id, payload);
        message.success(statusOverride === "active" ? "Produk berhasil dipublikasikan" : "Produk berhasil disimpan");
      } else {
        await createProduct(payload);
        message.success(statusOverride === "active" ? "Produk berhasil dipublikasikan" : statusOverride === "inactive" ? "Produk disimpan sebagai draft" : "Produk berhasil ditambahkan");
      }
      navigate("/admin/produk");
    } catch (error: any) {
      if (error?.errorFields) return;
      message.error(getErrorMessage(error, "Gagal menyimpan produk"));
    } finally {
      setSaving(false);
    }
  }

  const previewImage = images.find((image) => image.isPrimary)?.imageUrl ?? images[0]?.imageUrl;
  const profit = Number(basePrice ?? 0) - Number(costPerItem ?? 0);
  const margin = Number(basePrice) > 0 ? (profit / Number(basePrice)) * 100 : 0;
  const effectiveStock = hasVariants
    ? variants.reduce((sum: number, v: any) => sum + Number(v?.stock ?? 0), 0)
    : Number(stock ?? 0);
  const stockState = !trackInventory
    ? { label: "Tidak dilacak", color: "default" }
    : effectiveStock <= 0
      ? { label: "Habis", color: "red" }
      : effectiveStock <= Number(lowStockThreshold ?? 5)
        ? { label: "Stok rendah", color: "gold" }
        : { label: "Tersedia", color: "green" };

  return (
    <div className="pb-20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Title level={3} className="mb-0! text-[24px]! font-semibold tracking-tight text-slate-900">
            {isEdit ? "Edit Produk" : "Tambah Produk"}
          </Title>
          <Tag color={STATUS_META[status ?? "active"].color} className="m-0 rounded-full px-2.5 py-0.5">
            {STATUS_META[status ?? "active"].label}
          </Tag>
        </div>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/admin/produk")} className="text-slate-600">
          Kembali
        </Button>
      </div>

      {loadError ? (
        <Alert
          type="error"
          showIcon
          message="Produk tidak dapat dimuat"
          description={loadError}
          action={<Button onClick={() => navigate("/admin/produk")}>Kembali</Button>}
          className="rounded-xl"
        />
      ) : (
        <Form form={form} layout="vertical" initialValues={defaultValues} requiredMark={false} className="[&_.ant-form-item]:mb-4 [&_.ant-form-item-label]:pb-1">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-4">
              <Section title="Informasi Produk" description="Detail utama yang dilihat pembeli.">
                <Form.Item
                  name="name"
                  label={<FieldLabel hint={`${String(name ?? "").length}/120`}>Nama produk</FieldLabel>}
                  rules={[{ required: true, message: "Nama produk wajib diisi" }]}
                  className="!mb-4"
                >
                  <Input size="large" maxLength={120} placeholder="Masukkan nama produk" />
                </Form.Item>
                <Form.Item name="description" label="Deskripsi" className="!mb-0">
                  <Input.TextArea rows={5} showCount maxLength={1000} placeholder="Jelaskan fitur, manfaat, dan detail penting produk..." className="resize-y" />
                </Form.Item>
              </Section>

              <Section title="Media Produk" description="Unggah foto produk." extra={<Text className="text-xs text-slate-400">{images.length}/8</Text>}>
                <ImagePicker value={images} onChange={setImages} max={8} label="foto" />
              </Section>

              <Section title="Harga" description="Harga jual, pembanding, dan biaya.">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Form.Item name="basePrice" label="Harga jual" rules={[{ required: true, message: "Harga wajib diisi" }]} normalize={(v) => String(v ?? "").replace(/[^\d]/g, "")} className="!mb-0">
                    <Input prefix="Rp" inputMode="numeric" placeholder="0" />
                  </Form.Item>
                  <Form.Item name="compareAtPrice" label="Harga coret" tooltip="Harga asli sebelum diskon." normalize={(v) => String(v ?? "").replace(/[^\d]/g, "")} className="!mb-0">
                    <Input prefix="Rp" inputMode="numeric" placeholder="0" />
                  </Form.Item>
                  <Form.Item name="costPerItem" label="Biaya per item" tooltip="Biaya modal, tidak tampil ke pembeli." normalize={(v) => String(v ?? "").replace(/[^\d]/g, "")} className="!mb-0">
                    <Input prefix="Rp" inputMode="numeric" placeholder="0" />
                  </Form.Item>
                </div>
                {Number(basePrice) > 0 && Number(costPerItem) > 0 ? (
                  <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-4 py-3 sm:max-w-sm">
                    <div>
                      <div className="text-xs text-slate-500">Profit</div>
                      <div className={`text-sm font-semibold ${profit >= 0 ? "text-[var(--success)]" : "text-red-600"}`}>{formatRupiah(profit)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Margin</div>
                      <div className={`text-sm font-semibold ${margin >= 0 ? "text-[var(--success)]" : "text-red-600"}`}>{margin.toFixed(1)}%</div>
                    </div>
                  </div>
                ) : null}
              </Section>

              <Section
                title="Inventori"
                description="SKU, stok, dan ketersediaan."
                extra={
                  <div className="flex items-center gap-2">
                    <Text className="text-xs text-slate-500">Lacak stok</Text>
                    <Form.Item name="trackInventory" valuePropName="checked" noStyle><Switch size="small" /></Form.Item>
                  </div>
                }
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Form.Item name="sku" label="SKU" className="!mb-0"><Input placeholder="PROD-001" /></Form.Item>
                  <Form.Item name="barcode" label="Barcode" className="!mb-0"><Input placeholder="Barcode" /></Form.Item>
                  <Form.Item name="unit" label="Satuan" className="!mb-0"><Input placeholder="pcs, kg, box" /></Form.Item>
                </div>
                {trackInventory ? (
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Form.Item name="stock" label="Jumlah stok" rules={[{ required: !hasVariants, message: "Stok wajib diisi" }]} extra={hasVariants ? "Dari total varian" : undefined} normalize={(v) => String(v ?? "").replace(/[^\d]/g, "")} className="!mb-0">
                      <Input inputMode="numeric" placeholder="0" disabled={Boolean(hasVariants)} />
                    </Form.Item>
                    <Form.Item name="lowStockThreshold" label="Batas stok rendah" normalize={(v) => String(v ?? "").replace(/[^\d]/g, "")} className="!mb-0">
                      <Input inputMode="numeric" placeholder="0" />
                    </Form.Item>
                    <div className="sm:pt-[30px]">
                      <div className="flex h-[38px] items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-3">
                        <span className="text-sm text-slate-600">Status</span>
                        <Tag color={stockState.color} className="m-0">{stockState.label}</Tag>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Alert type="info" showIcon icon={<InboxOutlined />} message="Stok tidak dilacak" className="mt-4 rounded-lg" />
                )}
              </Section>

              <Section
                title="Varian"
                description="Opsi ukuran, warna, dll."
                extra={
                  <div className="flex items-center gap-2">
                    <Text className="text-xs text-slate-500">Punya varian</Text>
                    <Form.Item name="hasVariants" valuePropName="checked" noStyle><Switch size="small" /></Form.Item>
                  </div>
                }
              >
                {hasVariants ? (
                  <Form.List name="variants">
                    {(fields, { add, remove }) => (
                      <div className="space-y-3">
                        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_40px] gap-3 text-xs font-medium text-slate-500 md:grid">
                          <span>Nama varian</span><span>Harga</span><span>Stok</span><span />
                        </div>
                        {fields.map((field) => (
                          <div key={field.key} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_40px] md:items-start md:border-0 md:p-0">
                            <Form.Item {...field} name={[field.name, "id"]} hidden><Input /></Form.Item>
                            <Form.Item {...field} name={[field.name, "name"]} rules={[{ required: true, message: "Wajib" }]} className="!mb-0">
                              <Input placeholder="Ukuran L / Merah" />
                            </Form.Item>
                            <Form.Item {...field} name={[field.name, "price"]} rules={[{ required: true, message: "Wajib" }]} normalize={(v) => String(v ?? "").replace(/[^\d]/g, "")} className="!mb-0">
                              <Input prefix="Rp" inputMode="numeric" placeholder="0" />
                            </Form.Item>
                            <Form.Item {...field} name={[field.name, "stock"]} rules={[{ required: trackInventory, message: "Wajib" }]} normalize={(v) => String(v ?? "").replace(/[^\d]/g, "")} className="!mb-0">
                              <Input inputMode="numeric" placeholder="0" disabled={!trackInventory} />
                            </Form.Item>
                            <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(field.name)} aria-label="Hapus varian" className="md:mt-0.5" />
                          </div>
                        ))}
                        <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ name: "", price: Number(basePrice ?? 0), stock: 0 })}>
                          Tambah varian
                        </Button>
                      </div>
                    )}
                  </Form.List>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 py-5 text-center text-sm text-slate-500">
                    Aktifkan toggle untuk menambah varian.
                  </div>
                )}
              </Section>
            </div>

            <aside className="space-y-4">
              <Section title="Status" description="Visibilitas produk.">
                <Form.Item name="status" label="Status produk" className="!mb-3">
                  <Select options={(Object.keys(STATUS_META) as ProductStatus[]).map((value) => ({ value, label: STATUS_META[value].label }))} />
                </Form.Item>
                <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600">{STATUS_META[status ?? "active"].description}</div>
                <Divider className="!my-3" />
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-slate-800">Produk unggulan</div>
                    <div className="text-xs text-slate-500">Tampilkan di sorotan.</div>
                  </div>
                  <Form.Item name="isFeatured" valuePropName="checked" noStyle><Switch size="small" /></Form.Item>
                </div>
              </Section>

              <Section title="Organisasi" description="Pengelompokan produk.">
                <Form.Item name="categoryId" label="Kategori" rules={[{ required: true, message: "Pilih kategori" }]} className="!mb-0">
                  <Select showSearch optionFilterProp="label" placeholder="Pilih kategori" options={categories.map((category) => ({ value: category.id, label: category.name }))} />
                </Form.Item>
              </Section>

              <Section title="Pratinjau" description="Tampilan di katalog.">
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <div className="aspect-[4/3] bg-slate-100">
                    {previewImage ? (
                      <Image src={previewImage} alt={name || "Produk"} width="100%" height="100%" className="h-full w-full object-cover" rootClassName="block h-full w-full" preview={false} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">Belum ada foto</div>
                    )}
                  </div>
                  <div className="space-y-1.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 truncate text-sm font-semibold text-slate-900">{name || "Nama produk"}</div>
                      {isFeatured ? <Tag color="gold" className="m-0 shrink-0">Unggulan</Tag> : null}
                    </div>
                    <div className="text-xs text-slate-500">{categoryName}</div>
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-base font-bold text-slate-900">{formatRupiah(Number(basePrice ?? 0))}</span>
                      {Number(compareAtPrice) > Number(basePrice) ? <span className="text-xs text-slate-400 line-through">{formatRupiah(Number(compareAtPrice))}</span> : null}
                    </div>
                    <div className="text-xs text-slate-500">
                      {hasVariants ? `${variants.length} varian` : trackInventory ? `Stok ${effectiveStock}` : "Stok tidak dilacak"}
                      {unit ? ` · ${unit}` : ""}
                    </div>
                  </div>
                </div>
              </Section>
            </aside>
          </div>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
            <div className="mx-auto flex max-w-7xl flex-col-reverse gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <Text className="hidden text-xs text-slate-500 sm:block">
                {isEdit ? "Perubahan disimpan ke produk ini." : "Produk baru akan dibuat setelah disimpan."}
              </Text>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                <Button onClick={() => navigate("/admin/produk")} disabled={saving}>Batal</Button>
                <Button onClick={() => void submit("inactive")} loading={saving} disabled={loading}>Simpan Draft</Button>
                <Button type="primary" onClick={() => void submit("active")} loading={saving} disabled={loading}>
                  Publikasikan
                </Button>
              </div>
            </div>
          </div>
        </Form>
      )}
    </div>
  );
}
