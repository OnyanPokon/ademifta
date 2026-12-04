import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, App, Button, Divider, Form, Input, Select, Switch, Tag, Typography } from "antd";
import { ArrowLeftOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { Category } from "../../api/catalog";
import type { DpType, ServicePayload, ServiceStatus } from "../../api/service";
import { getCategories } from "../../api/catalogApi";
import { createService, getAdminService, updateService } from "../../api/serviceApi";
import { DP_TYPE_OPTIONS, SLOT_OPTIONS, normalizeOptional, toAdminImages, type AdminImageInput } from "../../api/catalogAdmin";
import { getErrorMessage } from "../../api/client";
import { ImagePicker } from "../../components/catalog/admin/ImagePicker";

const { Title, Text } = Typography;

const STATUS_META: Record<ServiceStatus, { label: string; color: string; description: string }> = {
  active: { label: "Aktif", color: "green", description: "Tampil di katalog dan dapat dipesan." },
  inactive: { label: "Nonaktif", color: "default", description: "Disembunyikan dari katalog publik." },
  archived: { label: "Arsip", color: "orange", description: "Disimpan, tidak aktif dijual." },
};

const defaultValues = {
  name: "", description: "", categoryId: undefined, requirementsText: "", requirementsChecklist: [] as string[],
  status: "active" as ServiceStatus, isFeatured: false,
  hourlyEnabled: true, dailyEnabled: false,
  hourlyRate: "" as string | number, dailyRate: "" as string | number,
  minHours: "1" as string | number, minDays: "1" as string | number,
  maxHours: "" as string | number, maxDays: "" as string | number,
  unitCount: "1" as string | number, leadTimeHours: "" as string | number,
  operatingHoursStart: null as string | null, operatingHoursEnd: null as string | null,
  maxAdvanceDays: "" as string | number, startSlotMinutes: 60,
  dpEnabled: false, dpType: "percent" as DpType, dpValue: "10" as string | number,
};

function Section({ title, description, children, extra }: { title: string; description?: string; children: ReactNode; extra?: ReactNode }) {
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

const num = (v: unknown) => String(v ?? "").replace(/[^\d]/g, "");

export function ServiceFormPage() {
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
  const status = Form.useWatch("status", form) as ServiceStatus | undefined;
  const hourlyEnabled = Form.useWatch("hourlyEnabled", form);
  const dailyEnabled = Form.useWatch("dailyEnabled", form);
  const dpEnabled = Form.useWatch("dpEnabled", form);
  const dpType = Form.useWatch("dpType", form);

  useEffect(() => {
    let active = true;
    setLoading(true); setLoadError(null);
    Promise.all([getCategories("SERVICE"), id ? getAdminService(id) : Promise.resolve(null)])
      .then(([cats, service]) => {
        if (!active) return;
        setCategories(cats);
        if (service) {
          setImages(service.images.map((i) => ({ imageKey: i.imageKey, imageUrl: i.imageUrl, isPrimary: i.isPrimary })));
          form.setFieldsValue({
            ...defaultValues,
            name: service.name, description: service.description, categoryId: service.categoryId,
            requirementsText: service.requirementsText, requirementsChecklist: service.requirementsChecklist ?? [],
            status: service.status, isFeatured: service.isFeatured,
            hourlyEnabled: service.hourlyEnabled, dailyEnabled: service.dailyEnabled,
            hourlyRate: service.hourlyRate ?? "", dailyRate: service.dailyRate ?? "",
            minHours: service.minHours ?? 1, minDays: service.minDays ?? 1,
            maxHours: service.maxHours ?? "", maxDays: service.maxDays ?? "",
            unitCount: service.unitCount ?? 1, leadTimeHours: service.leadTimeHours ?? "",
            operatingHoursStart: service.operatingHoursStart, operatingHoursEnd: service.operatingHoursEnd,
            maxAdvanceDays: service.maxAdvanceDays ?? "", startSlotMinutes: service.startSlotMinutes ?? 60,
            dpEnabled: service.dpEnabled, dpType: service.dpType ?? "percent", dpValue: service.dpValue ?? 10,
          });
        } else { setImages([]); form.setFieldsValue(defaultValues); }
      })
      .catch((e) => { if (active) setLoadError(getErrorMessage(e, "Gagal memuat data jasa")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [form, id]);

  async function submit(statusOverride?: ServiceStatus) {
    try {
      const values = await form.validateFields();
      if (images.length === 0) return message.warning("Tambahkan minimal satu foto jasa");
      if (!values.hourlyEnabled && !values.dailyEnabled) return message.warning("Pilih minimal satu mode sewa");
      if (values.hourlyEnabled && Number(values.hourlyRate ?? 0) <= 0) return message.warning("Tarif per jam harus lebih dari 0");
      if (values.dailyEnabled && Number(values.dailyRate ?? 0) <= 0) return message.warning("Tarif per hari harus lebih dari 0");
      if (values.dpEnabled && Number(values.dpValue ?? 0) <= 0) return message.warning("Nominal DP harus lebih dari 0");
      if (values.dpEnabled && values.dpType === "percent" && Number(values.dpValue) > 100) return message.warning("Persentase DP maksimal 100%");
      const payload: ServicePayload = {
        name: values.name, description: values.description ?? "", categoryId: values.categoryId,
        requirementsText: values.requirementsText ?? "", requirementsChecklist: (values.requirementsChecklist ?? []).filter(Boolean),
        status: (statusOverride ?? values.status) as ServiceStatus, isFeatured: !!values.isFeatured, images: toAdminImages(images),
        hourlyEnabled: !!values.hourlyEnabled, dailyEnabled: !!values.dailyEnabled,
        hourlyRate: Number(values.hourlyRate ?? 0), dailyRate: Number(values.dailyRate ?? 0),
        minHours: Number(values.minHours ?? 0), minDays: Number(values.minDays ?? 0),
        maxHours: normalizeOptional(values.maxHours), maxDays: normalizeOptional(values.maxDays),
        unitCount: Number(values.unitCount ?? 1), leadTimeHours: normalizeOptional(values.leadTimeHours),
        operatingHoursStart: values.operatingHoursStart || null, operatingHoursEnd: values.operatingHoursEnd || null,
        maxAdvanceDays: normalizeOptional(values.maxAdvanceDays), startSlotMinutes: Number(values.startSlotMinutes ?? 60),
        dpEnabled: !!values.dpEnabled, dpType: values.dpEnabled ? (values.dpType as DpType) : null, dpValue: values.dpEnabled ? Number(values.dpValue ?? 0) : null,
      };
      setSaving(true);
      if (id) { await updateService(id, payload); message.success("Jasa berhasil disimpan"); }
      else { await createService(payload); message.success(statusOverride === "inactive" ? "Jasa disimpan sebagai draft" : "Jasa berhasil dipublikasikan"); }
      navigate("/admin/jasa");
    } catch (e: any) { if (e?.errorFields) return; message.error(getErrorMessage(e, "Gagal menyimpan jasa")); }
    finally { setSaving(false); }
  }

  return (
    <div className="pb-20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Title level={3} className="mb-0! text-[24px]! font-semibold tracking-tight text-slate-900">{isEdit ? "Edit Jasa" : "Tambah Jasa"}</Title>
          <Tag color={STATUS_META[status ?? "active"].color} className="m-0 rounded-full px-2.5 py-0.5">{STATUS_META[status ?? "active"].label}</Tag>
        </div>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/admin/jasa")} className="text-slate-600">Kembali</Button>
      </div>
      {loadError ? (
        <Alert type="error" showIcon message="Jasa tidak dapat dimuat" description={loadError} action={<Button onClick={() => navigate("/admin/jasa")}>Kembali</Button>} className="rounded-xl" />
      ) : (
        <Form form={form} layout="vertical" initialValues={defaultValues} requiredMark={false} className="[&_.ant-form-item]:mb-4 [&_.ant-form-item-label]:pb-1">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-4">
              <Section title="Informasi Jasa" description="Detail utama yang dilihat pembeli.">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Form.Item name="name" label="Nama jasa" rules={[{ required: true, message: "Nama jasa wajib diisi" }]} className="!mb-0 md:col-span-2"><Input size="large" placeholder="Contoh: Sewa Aula Desa" /></Form.Item>
                  <Form.Item name="categoryId" label="Kategori" rules={[{ required: true, message: "Pilih kategori" }]} className="!mb-0"><Select placeholder="Pilih kategori" options={categories.map((c) => ({ value: c.id, label: c.name }))} /></Form.Item>
                </div>
                <Form.Item name="description" label="Deskripsi" className="!mt-4 !mb-0"><Input.TextArea rows={4} showCount maxLength={1000} placeholder="Jelaskan layanan, kondisi aset, dan hal penting lainnya." className="resize-y" /></Form.Item>
              </Section>
              <Section title="Media Jasa" description="Unggah foto jasa." extra={<Text className="text-xs text-slate-400">{images.length}/8</Text>}>
                <ImagePicker value={images} onChange={setImages} max={8} label="foto" />
              </Section>
              <Section title="Mode Sewa & Tarif" description="Atur mode sewa, tarif, dan batas durasi.">
                <div className="flex flex-wrap gap-6">
                  <div className="flex items-center gap-2"><Text className="text-sm text-slate-700">Sewa per jam</Text><Form.Item name="hourlyEnabled" valuePropName="checked" noStyle><Switch size="small" /></Form.Item></div>
                  <div className="flex items-center gap-2"><Text className="text-sm text-slate-700">Sewa per hari</Text><Form.Item name="dailyEnabled" valuePropName="checked" noStyle><Switch size="small" /></Form.Item></div>
                </div>
                {!hourlyEnabled && !dailyEnabled ? <Alert type="warning" showIcon message="Pilih minimal satu mode sewa" className="mt-3 rounded-lg" /> : null}
                {hourlyEnabled ? <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Form.Item name="hourlyRate" label="Tarif per jam" rules={[{ required: true, message: "Wajib diisi" }]} normalize={num} className="!mb-0"><Input prefix="Rp" inputMode="numeric" placeholder="0" /></Form.Item>
                  <Form.Item name="minHours" label="Min. jam" rules={[{ required: true }]} normalize={num} className="!mb-0"><Input inputMode="numeric" placeholder="1" /></Form.Item>
                  <Form.Item name="maxHours" label="Maks. jam" normalize={num} className="!mb-0"><Input inputMode="numeric" placeholder="Opsional" /></Form.Item>
                </div> : null}
                {dailyEnabled ? <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Form.Item name="dailyRate" label="Tarif per hari" rules={[{ required: true, message: "Wajib diisi" }]} normalize={num} className="!mb-0"><Input prefix="Rp" inputMode="numeric" placeholder="0" /></Form.Item>
                  <Form.Item name="minDays" label="Min. hari" rules={[{ required: true }]} normalize={num} className="!mb-0"><Input inputMode="numeric" placeholder="1" /></Form.Item>
                  <Form.Item name="maxDays" label="Maks. hari" normalize={num} className="!mb-0"><Input inputMode="numeric" placeholder="Opsional" /></Form.Item>
                </div> : null}
              </Section>
              <Section title="Ketersediaan & Jadwal" description="Unit, lead time, jam operasional, dan slot.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                  <Form.Item name="unitCount" label="Jumlah unit/aset" rules={[{ required: true }]} normalize={num} className="!mb-0"><Input inputMode="numeric" placeholder="1" /></Form.Item>
                  <Form.Item name="leadTimeHours" label="Lead time (jam)" normalize={num} className="!mb-0"><Input inputMode="numeric" placeholder="Opsional" /></Form.Item>
                  <Form.Item name="maxAdvanceDays" label="Maks. hari ke depan" normalize={num} className="!mb-0"><Input inputMode="numeric" placeholder="Opsional" /></Form.Item>
                  <Form.Item name="operatingHoursStart" label="Jam buka" className="!mb-0"><Input type="time" /></Form.Item>
                  <Form.Item name="operatingHoursEnd" label="Jam tutup" className="!mb-0"><Input type="time" /></Form.Item>
                  <Form.Item name="startSlotMinutes" label="Kelipatan jam mulai" className="!mb-0"><Select options={SLOT_OPTIONS} /></Form.Item>
                </div>
              </Section>
              <Section title="Syarat & Ketentuan" description="Catatan dan checklist syarat pemesanan.">
                <Form.Item name="requirementsText" label="Catatan syarat tambahan" className="!mb-4"><Input.TextArea rows={2} placeholder="Contoh: membawa KTP dan surat permohonan dari RT" /></Form.Item>
                <Form.List name="requirementsChecklist">
                  {(fields, { add, remove }) => (
                    <div className="space-y-2">
                      {fields.map((field) => (
                        <div key={field.key} className="flex items-start gap-2">
                          <Form.Item {...field} rules={[{ required: true, message: "Wajib diisi" }]} className="!mb-0 flex-1"><Input placeholder="Contoh: KTP pemesan" /></Form.Item>
                          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(field.name)} aria-label="Hapus syarat" />
                        </div>
                      ))}
                      <Button type="dashed" icon={<PlusOutlined />} onClick={() => add("")}>Tambah poin syarat</Button>
                    </div>
                  )}
                </Form.List>
              </Section>
              <Section title="Uang Muka (DP)" description="Konfigurasi pembayaran DP jika diperlukan.">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
                  <div><div className="text-sm font-medium text-slate-800">Aktifkan DP</div><Text className="text-xs text-slate-500">Pembeli membayar sebagian di awal.</Text></div>
                  <Form.Item name="dpEnabled" valuePropName="checked" noStyle><Switch /></Form.Item>
                </div>
                {dpEnabled ? <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Form.Item name="dpType" label="Jenis DP" rules={[{ required: true }]} className="!mb-0"><Select options={DP_TYPE_OPTIONS} /></Form.Item>
                  <Form.Item name="dpValue" label={dpType === "fixed" ? "Nominal DP" : "Persentase DP (%)"} rules={[{ required: true }]} normalize={num} className="!mb-0"><Input prefix={dpType === "fixed" ? "Rp" : undefined} suffix={dpType === "percent" ? "%" : undefined} inputMode="numeric" placeholder="0" /></Form.Item>
                </div> : null}
              </Section>
            </div>
            <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
              <Section title="Status & Penayangan" description="Visibilitas jasa di katalog.">
                <Form.Item name="status" label="Status" className="!mb-3"><Select options={(Object.keys(STATUS_META) as ServiceStatus[]).map((v) => ({ value: v, label: STATUS_META[v].label }))} /></Form.Item>
                <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600">{STATUS_META[status ?? "active"].description}</div>
                <Divider className="!my-3" />
                <div className="flex items-center justify-between gap-3">
                  <div><div className="text-sm font-medium text-slate-800">Jasa unggulan</div><div className="text-xs text-slate-500">Tampilkan di sorotan.</div></div>
                  <Form.Item name="isFeatured" valuePropName="checked" noStyle><Switch size="small" /></Form.Item>
                </div>
              </Section>
              <Section title="Organisasi" description="Pengelompokan jasa.">
                <Form.Item name="categoryId" label="Kategori" rules={[{ required: true, message: "Pilih kategori" }]} className="!mb-0"><Select showSearch optionFilterProp="label" placeholder="Pilih kategori" options={categories.map((c) => ({ value: c.id, label: c.name }))} /></Form.Item>
              </Section>
            </aside>
          </div>
          <div className="sticky bottom-0 z-10 -mx-4 mt-5 border-t border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Text className="text-xs text-slate-500">{isEdit ? "Perubahan disimpan ke jasa ini." : "Jasa baru akan dibuat setelah disimpan."}</Text>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                <Button onClick={() => navigate("/admin/jasa")} disabled={saving}>Batal</Button>
                <Button onClick={() => void submit("inactive")} loading={saving} disabled={loading}>Simpan Draft</Button>
                <Button type="primary" onClick={() => void submit("active")} loading={saving} disabled={loading}>Publikasikan</Button>
              </div>
            </div>
          </div>
        </Form>
      )}
    </div>
  );
}
