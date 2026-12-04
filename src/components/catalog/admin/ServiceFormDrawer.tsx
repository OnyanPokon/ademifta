import { useEffect, useState } from "react";
import {
  Alert,
  App,
  Button,
  Col,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Switch,
} from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { Category } from "../../../api/catalog";
import type { DpType, Service, ServicePayload, ServiceStatus } from "../../../api/service";
import { createService, updateService } from "../../../api/serviceApi";
import {
  DP_TYPE_OPTIONS,
  normalizeOptional,
  SLOT_OPTIONS,
  STATUS_OPTIONS,
  toAdminImages,
  type AdminImageInput,
} from "../../../api/catalogAdmin";
import { getErrorMessage } from "../../../api/client";
import { ImagePicker } from "./ImagePicker";

interface ServiceFormDrawerProps {
  open: boolean;
  service: Service | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}

const defaultValues = {
  name: "",
  description: "",
  categoryId: undefined,
  requirementsText: "",
  requirementsChecklist: [],
  status: "active" as ServiceStatus,
  isFeatured: false,
  hourlyEnabled: true,
  dailyEnabled: false,
  hourlyRate: 0,
  dailyRate: 0,
  minHours: 1,
  minDays: 1,
  maxHours: null,
  maxDays: null,
  unitCount: 1,
  leadTimeHours: null,
  operatingHoursStart: null,
  operatingHoursEnd: null,
  maxAdvanceDays: null,
  startSlotMinutes: 60,
  dpEnabled: false,
  dpType: "percent" as DpType,
  dpValue: 10,
};

export function ServiceFormDrawer({
  open,
  service,
  categories,
  onClose,
  onSaved,
}: ServiceFormDrawerProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [images, setImages] = useState<AdminImageInput[]>([]);
  const [saving, setSaving] = useState(false);
  const hourlyEnabled = Form.useWatch("hourlyEnabled", form);
  const dailyEnabled = Form.useWatch("dailyEnabled", form);
  const dpEnabled = Form.useWatch("dpEnabled", form);
  const dpType = Form.useWatch("dpType", form);

  useEffect(() => {
    if (!open) return;
    if (service) {
      setImages(service.images.map((image) => ({
        imageKey: image.imageKey,
        imageUrl: image.imageUrl,
        isPrimary: image.isPrimary,
      })));
      form.setFieldsValue({
        name: service.name,
        description: service.description,
        categoryId: service.categoryId,
        requirementsText: service.requirementsText,
        requirementsChecklist: service.requirementsChecklist,
        status: service.status,
        isFeatured: service.isFeatured,
        hourlyEnabled: service.hourlyEnabled,
        dailyEnabled: service.dailyEnabled,
        hourlyRate: service.hourlyRate ?? 0,
        dailyRate: service.dailyRate ?? 0,
        minHours: service.minHours ?? 1,
        minDays: service.minDays ?? 1,
        maxHours: service.maxHours,
        maxDays: service.maxDays,
        unitCount: service.unitCount,
        leadTimeHours: service.leadTimeHours,
        operatingHoursStart: service.operatingHoursStart,
        operatingHoursEnd: service.operatingHoursEnd,
        maxAdvanceDays: service.maxAdvanceDays,
        startSlotMinutes: service.startSlotMinutes,
        dpEnabled: service.dpEnabled,
        dpType: service.dpType ?? "percent",
        dpValue: service.dpValue ?? 10,
      });
    } else {
      setImages([]);
      form.setFieldsValue(defaultValues);
    }
  }, [form, open, service]);

  async function handleFinish(values: any) {
    if (images.length === 0) {
      message.warning("Minimal 1 foto jasa");
      return;
    }
    if (!values.hourlyEnabled && !values.dailyEnabled) {
      message.warning("Pilih minimal satu mode sewa");
      return;
    }
    if (values.hourlyEnabled && Number(values.hourlyRate ?? 0) <= 0) {
      message.warning("Tarif per jam harus lebih dari 0");
      return;
    }
    if (values.dailyEnabled && Number(values.dailyRate ?? 0) <= 0) {
      message.warning("Tarif per hari harus lebih dari 0");
      return;
    }
    if (values.hourlyEnabled && values.maxHours && Number(values.maxHours) < Number(values.minHours)) {
      message.warning("Maksimum jam tidak boleh lebih kecil dari minimum");
      return;
    }
    if (values.dailyEnabled && values.maxDays && Number(values.maxDays) < Number(values.minDays)) {
      message.warning("Maksimum hari tidak boleh lebih kecil dari minimum");
      return;
    }
    if (values.dpEnabled && Number(values.dpValue ?? 0) <= 0) {
      message.warning("Nominal DP harus lebih dari 0");
      return;
    }
    if (values.dpEnabled && values.dpType === "percent" && Number(values.dpValue) > 100) {
      message.warning("Persentase DP maksimal 100%");
      return;
    }

    const payload: ServicePayload = {
      name: values.name,
      description: values.description ?? "",
      categoryId: values.categoryId,
      requirementsText: values.requirementsText ?? "",
      requirementsChecklist: (values.requirementsChecklist ?? []).filter(Boolean),
      status: values.status as ServiceStatus,
      isFeatured: !!values.isFeatured,
      images: toAdminImages(images),
      hourlyEnabled: !!values.hourlyEnabled,
      dailyEnabled: !!values.dailyEnabled,
      hourlyRate: Number(values.hourlyRate ?? 0),
      dailyRate: Number(values.dailyRate ?? 0),
      minHours: Number(values.minHours ?? 0),
      minDays: Number(values.minDays ?? 0),
      maxHours: normalizeOptional(values.maxHours),
      maxDays: normalizeOptional(values.maxDays),
      unitCount: Number(values.unitCount ?? 1),
      leadTimeHours: normalizeOptional(values.leadTimeHours),
      operatingHoursStart: values.operatingHoursStart || null,
      operatingHoursEnd: values.operatingHoursEnd || null,
      maxAdvanceDays: normalizeOptional(values.maxAdvanceDays),
      startSlotMinutes: Number(values.startSlotMinutes ?? 60),
      dpEnabled: !!values.dpEnabled,
      dpType: values.dpEnabled ? (values.dpType as DpType) : null,
      dpValue: values.dpEnabled ? Number(values.dpValue ?? 0) : null,
    };

    setSaving(true);
    try {
      if (service) {
        await updateService(service.id, payload);
        message.success("Jasa diperbarui");
      } else {
        await createService(payload);
        message.success("Jasa ditambahkan");
      }
      onSaved();
      onClose();
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal menyimpan jasa"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer
      open={open}
      width={760}
      onClose={onClose}
      title={service ? "Edit jasa" : "Tambah jasa"}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Batal</Button>
          <Button type="primary" loading={saving} onClick={() => form.submit()}>
            {service ? "Simpan perubahan" : "Tambah jasa"}
          </Button>
        </div>
      }
    >
      <Form form={form} layout="vertical" onFinish={handleFinish} initialValues={defaultValues}>
        <Divider titlePlacement="left">Identitas jasa</Divider>
        <Row gutter={12}>
          <Col xs={24} md={16}>
            <Form.Item name="name" label="Nama jasa" rules={[{ required: true, message: "Nama jasa wajib diisi" }]}>
              <Input placeholder="Contoh: Sewa Aula Desa" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="categoryId" label="Kategori" rules={[{ required: true, message: "Pilih kategori" }]}>
              <Select
                placeholder="Pilih kategori"
                options={categories.map((category) => ({ value: category.id, label: category.name }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="description" label="Deskripsi">
          <Input.TextArea rows={3} placeholder="Jelaskan layanan, kondisi aset, dan hal penting lainnya" />
        </Form.Item>

        <Divider titlePlacement="left">Foto jasa</Divider>
        <Form.Item label="Galeri jasa">
          <ImagePicker value={images} onChange={setImages} max={8} label="foto" />
        </Form.Item>

        <Divider titlePlacement="left">Syarat & ketentuan</Divider>
        <Form.Item name="requirementsText" label="Catatan syarat tambahan">
          <Input.TextArea rows={2} placeholder="Contoh: membawa KTP dan surat permohonan dari RT" />
        </Form.Item>
        <Form.List name="requirementsChecklist">
          {(fields, { add, remove }) => (
            <div className="flex w-full flex-col gap-2">
              {fields.map((field) => (
                <Row gutter={8} align="middle" key={field.key}>
                  <Col flex="auto">
                    <Form.Item {...field} rules={[{ required: true, message: "Poin syarat wajib diisi" }]}>
                      <Input placeholder="Contoh: KTP pemesan" />
                    </Form.Item>
                  </Col>
                  <Col flex="40px">
                    <Form.Item>
                      <Button danger icon={<DeleteOutlined />} onClick={() => remove(field.name)} />
                    </Form.Item>
                  </Col>
                </Row>
              ))}
              <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add("")}>
                Tambah poin syarat
              </Button>
            </div>
          )}
        </Form.List>

        <Divider titlePlacement="left">Mode sewa & tarif</Divider>
        <Space size={24} wrap>
          <Form.Item name="hourlyEnabled" label="Sewa per jam" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="dailyEnabled" label="Sewa per hari" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Space>
        {!hourlyEnabled && !dailyEnabled ? (
          <Alert type="warning" showIcon message="Pilih minimal satu mode sewa" className="mb-3" />
        ) : null}
        <Row gutter={12}>
          {hourlyEnabled ? (
            <>
              <Col xs={24} md={8}>
                <Form.Item name="hourlyRate" label="Tarif per jam (Rp)" rules={[{ required: true }]}>
                  <InputNumber min={1} className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={12} md={5}>
                <Form.Item name="minHours" label="Min. jam" rules={[{ required: true }]}>
                  <InputNumber min={1} className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={12} md={5}>
                <Form.Item name="maxHours" label="Maks. jam">
                  <InputNumber min={1} className="w-full" placeholder="Opsional" />
                </Form.Item>
              </Col>
            </>
          ) : null}
          {dailyEnabled ? (
            <>
              <Col xs={24} md={8}>
                <Form.Item name="dailyRate" label="Tarif per hari (Rp)" rules={[{ required: true }]}>
                  <InputNumber min={1} className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={12} md={5}>
                <Form.Item name="minDays" label="Min. hari" rules={[{ required: true }]}>
                  <InputNumber min={1} className="w-full" />
                </Form.Item>
              </Col>
              <Col xs={12} md={5}>
                <Form.Item name="maxDays" label="Maks. hari">
                  <InputNumber min={1} className="w-full" placeholder="Opsional" />
                </Form.Item>
              </Col>
            </>
          ) : null}
        </Row>

        <Divider titlePlacement="left">Ketersediaan & jadwal</Divider>
        <Row gutter={12}>
          <Col xs={12} md={6}>
            <Form.Item name="unitCount" label="Jumlah unit/aset" rules={[{ required: true }]}>
              <InputNumber min={1} className="w-full" />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="leadTimeHours" label="Lead time (jam)">
              <InputNumber min={0} className="w-full" placeholder="Opsional" />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="operatingHoursStart" label="Jam buka">
              <Input type="time" />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="operatingHoursEnd" label="Jam tutup">
              <Input type="time" />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="maxAdvanceDays" label="Maks. hari ke depan">
              <InputNumber min={0} className="w-full" placeholder="Opsional" />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="startSlotMinutes" label="Kelipatan jam mulai">
              <Select options={SLOT_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>

        <Divider titlePlacement="left">Skema uang muka</Divider>
        <Form.Item name="dpEnabled" label="Aktifkan DP" valuePropName="checked">
          <Switch />
        </Form.Item>
        {dpEnabled ? (
          <Row gutter={12}>
            <Col xs={24} md={12}>
              <Form.Item name="dpType" label="Jenis DP" rules={[{ required: true }]}>
                <Select className="w-full" options={DP_TYPE_OPTIONS} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="dpValue"
                label={dpType === "fixed" ? "Nominal DP (Rp)" : "Persentase DP (%)"}
                rules={[{ required: true }]}
              >
                <InputNumber min={1} max={dpType === "percent" ? 100 : undefined} className="w-full" />
              </Form.Item>
            </Col>
          </Row>
        ) : null}

        <Divider titlePlacement="left">Penayangan</Divider>
        <Row gutter={12}>
          <Col xs={24} md={12}>
            <Form.Item name="status" label="Status">
              <Select options={STATUS_OPTIONS.map((option) => ({ ...option }))} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="isFeatured" label="Tampilkan sebagai unggulan" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Drawer>
  );
}
