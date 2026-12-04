import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  App,
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Space,
  Spin,
  Switch,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  PlusOutlined,
  StarFilled,
  StarOutlined,
} from "@ant-design/icons";
import {
  createAddress,
  deleteAddress,
  getAddresses,
  setDefaultAddress,
  updateAddress,
  type Address,
  type AddressInput,
} from "../api/addresses";
import { getErrorMessage } from "../api/client";
import { MapPicker } from "../components/addresses/MapPicker";
import { DashboardPageHeader, DashboardSectionCard } from "../components/dashboard/ui";

const { Text } = Typography;
const DEFAULT_MAP_ZOOM = 13;

interface AddressFormValues {
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  rt?: string;
  rw?: string;
  kelurahan?: string;
  kecamatan?: string;
  kota?: string;
  provinsi?: string;
  postalCode?: string;
  latitude?: number | null;
  longitude?: number | null;
  mapUrl?: string;
  note?: string;
  isDefault: boolean;
  zoom?: number;
}

function buildMapUrl(zoom: number, latitude: number, longitude: number) {
  return `https://www.openstreetmap.org/#map=${zoom}/${latitude}/${longitude}`;
}

function getZoomFromMapUrl(url: string | null | undefined) {
  if (!url) return undefined;
  const match = url.match(/#map=(\d+)\//);
  if (!match) return undefined;
  const zoom = Number(match[1]);
  return Number.isFinite(zoom) ? Math.min(19, Math.max(1, zoom)) : undefined;
}

function isCoordinateFilled(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function formatAddress(address: Address) {
  return [
    address.addressLine,
    address.rt ? `RT ${address.rt}` : null,
    address.rw ? `RW ${address.rw}` : null,
    address.kelurahan,
    address.kecamatan,
    address.kota,
    address.provinsi,
    address.postalCode,
  ]
    .filter((part): part is string => Boolean(part))
    .join(", ");
}

function getAddressMapUrl(address: Address) {
  if (address.latitude === null || address.longitude === null) return null;
  if (address.mapUrl) return address.mapUrl;
  return buildMapUrl(getZoomFromMapUrl(address.mapUrl) ?? DEFAULT_MAP_ZOOM, address.latitude, address.longitude);
}

function toAddressInput(values: AddressFormValues): AddressInput {
  let point: { latitude: number; longitude: number } | null = null;
  if (isCoordinateFilled(values.latitude) && isCoordinateFilled(values.longitude)) {
    point = { latitude: values.latitude, longitude: values.longitude };
  }
  const zoom = values.zoom ?? getZoomFromMapUrl(values.mapUrl) ?? DEFAULT_MAP_ZOOM;

  return {
    label: values.label.trim(),
    recipientName: values.recipientName.trim(),
    phone: values.phone.trim(),
    addressLine: values.addressLine.trim(),
    rt: values.rt?.trim() || undefined,
    rw: values.rw?.trim() || undefined,
    kelurahan: values.kelurahan?.trim() || undefined,
    kecamatan: values.kecamatan?.trim() || undefined,
    kota: values.kota?.trim() || undefined,
    provinsi: values.provinsi?.trim() || undefined,
    postalCode: values.postalCode?.trim() || undefined,
    latitude: point?.latitude ?? null,
    longitude: point?.longitude ?? null,
    mapUrl: point ? buildMapUrl(zoom, point.latitude, point.longitude) : undefined,
    note: values.note?.trim() || undefined,
    isDefault: values.isDefault,
  };
}

export function AddressBookPage() {
  const { message } = App.useApp();
  const [form] = Form.useForm<AddressFormValues>();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [defaultingId, setDefaultingId] = useState<string | null>(null);

  const watchedLatitude = Form.useWatch("latitude", form);
  const watchedLongitude = Form.useWatch("longitude", form);
  const watchedZoom = Form.useWatch("zoom", form);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAddresses();
      setAddresses(data);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat daftar alamat"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const coordinateRules = [
    {
      validator: (_rule: unknown, _value: unknown) => {
        const latitude = form.getFieldValue("latitude") as unknown;
        const longitude = form.getFieldValue("longitude") as unknown;
        if (!isCoordinateFilled(latitude) && !isCoordinateFilled(longitude)) return Promise.resolve();
        if (!isCoordinateFilled(latitude) || !isCoordinateFilled(longitude)) {
          return Promise.reject(new Error("Latitude dan longitude wajib diisi bersamaan"));
        }
        if (latitude < -90 || latitude > 90) {
          return Promise.reject(new Error("Latitude harus antara -90 dan 90"));
        }
        if (longitude < -180 || longitude > 180) {
          return Promise.reject(new Error("Longitude harus antara -180 dan 180"));
        }
        return Promise.resolve();
      },
    },
  ];

  function openCreate() {
    form.resetFields();
    form.setFieldsValue({ isDefault: addresses.length === 0, zoom: DEFAULT_MAP_ZOOM });
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(address: Address) {
    form.resetFields();
    form.setFieldsValue({
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      addressLine: address.addressLine,
      rt: address.rt ?? undefined,
      rw: address.rw ?? undefined,
      kelurahan: address.kelurahan ?? undefined,
      kecamatan: address.kecamatan ?? undefined,
      kota: address.kota ?? undefined,
      provinsi: address.provinsi ?? undefined,
      postalCode: address.postalCode ?? undefined,
      latitude: address.latitude,
      longitude: address.longitude,
      mapUrl: address.mapUrl ?? undefined,
      note: address.note ?? undefined,
      isDefault: address.isDefault,
      zoom: getZoomFromMapUrl(address.mapUrl) ?? DEFAULT_MAP_ZOOM,
    });
    setEditing(address);
    setModalOpen(true);
  }

  function handleMapChange(point: {
    latitude: number;
    longitude: number;
    zoom: number;
    mapUrl: string;
  }) {
    form.setFieldsValue({
      latitude: point.latitude,
      longitude: point.longitude,
      zoom: point.zoom,
      mapUrl: point.mapUrl,
    });
    void form.validateFields(["latitude", "longitude"]);
  }

  async function onSubmit(values: AddressFormValues) {
    setSaving(true);
    try {
      const input = toAddressInput(values);
      if (editing) {
        await updateAddress(editing.id, input);
        message.success("Alamat berhasil diperbarui");
      } else {
        await createAddress(input);
        message.success("Alamat berhasil ditambahkan");
      }
      setModalOpen(false);
      form.resetFields();
      await load();
    } catch (err) {
      message.error(getErrorMessage(err, editing ? "Gagal memperbarui alamat" : "Gagal menambahkan alamat"));
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(address: Address) {
    setDeletingId(address.id);
    try {
      await deleteAddress(address.id);
      message.success("Alamat berhasil dihapus");
      await load();
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal menghapus alamat"));
    } finally {
      setDeletingId(null);
    }
  }

  async function onSetDefault(address: Address) {
    if (address.isDefault) return;
    setDefaultingId(address.id);
    try {
      await setDefaultAddress(address.id);
      message.success("Alamat utama berhasil diperbarui");
      await load();
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal menjadikan alamat sebagai utama"));
    } finally {
      setDefaultingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <DashboardPageHeader
        title="Buku Alamat"
        description="Kelola alamat pengantaran, titik lokasi, dan alamat utama untuk pesanan produk."
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Tambah Alamat
          </Button>
        }
      />

      <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-5 py-4">
        <EnvironmentOutlined className="mt-0.5 text-lg text-[#0B5ED7]" />
        <div>
          <div className="text-sm font-medium text-slate-800">Alamat utama dipakai otomatis saat checkout</div>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            Tambahkan titik lokasi pada peta agar kurir lebih mudah menemukan alamat Anda. Titik lokasi opsional.
          </p>
        </div>
      </div>

      {error ? <Alert type="error" showIcon message={error} /> : null}

      <DashboardSectionCard
        title="Alamat Tersimpan"
        description={`${addresses.length} alamat tersedia pada akun Anda`}
      >
        {loading ? (
          <div className="flex justify-center py-12">
            <Spin tip="Memuat alamat..." />
          </div>
        ) : addresses.length === 0 ? (
          <div className="dashboard-empty-panel">
            <EnvironmentOutlined className="text-4xl text-slate-300" />
            <h3>Belum ada alamat</h3>
            <p>Tambahkan alamat pengantaran agar proses checkout produk lebih cepat.</p>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Tambah Alamat Pertama
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {addresses.map((address) => {
              const mapUrl = getAddressMapUrl(address);
              return (
                <div
                  key={address.id}
                  className="flex h-full flex-col rounded-xl border border-slate-200/80 bg-white p-5 transition hover:border-[#0B5ED7]/40 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg text-[#0B5ED7]">
                      <EnvironmentOutlined />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Text strong className="text-base text-slate-900">{address.label}</Text>
                        {address.isDefault ? (
                          <Tag color="blue" icon={<StarFilled />} className="!m-0 !rounded-full">
                            Utama
                          </Tag>
                        ) : null}
                      </div>
                      <Text type="secondary" className="mt-1 block text-xs">
                        {address.recipientName} · {address.phone}
                      </Text>
                    </div>
                    <Space size={0} className="shrink-0">
                      <Tooltip title="Ubah alamat">
                        <Button
                          type="text"
                          size="small"
                          icon={<EditOutlined />}
                          onClick={() => openEdit(address)}
                          aria-label="Ubah alamat"
                        />
                      </Tooltip>
                      <Popconfirm
                        title="Hapus alamat ini?"
                        description="Alamat yang dihapus tidak dapat dikembalikan."
                        okText="Hapus"
                        cancelText="Batal"
                        okButtonProps={{ danger: true, loading: deletingId === address.id }}
                        onConfirm={() => void onDelete(address)}
                      >
                        <Tooltip title="Hapus alamat">
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            aria-label="Hapus alamat"
                          />
                        </Tooltip>
                      </Popconfirm>
                    </Space>
                  </div>

                  <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                    <Text className="block text-sm leading-relaxed text-slate-700">
                      {formatAddress(address)}
                    </Text>
                    {address.note ? (
                      <Text type="secondary" className="mt-2 block text-xs italic">
                        {address.note}
                      </Text>
                    ) : null}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-slate-500">
                    <div>
                      <Text type="secondary" className="text-[11px] uppercase tracking-wide">Titik lokasi</Text>
                      <div className="mt-0.5">
                        {isCoordinateFilled(address.latitude) && isCoordinateFilled(address.longitude)
                          ? `${address.latitude.toFixed(6)}, ${address.longitude.toFixed(6)}`
                          : "Belum ditentukan"}
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    {mapUrl ? (
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0B5ED7] hover:underline"
                      >
                        <EnvironmentOutlined />
                        Lihat peta
                      </a>
                    ) : (
                      <Text type="secondary" className="text-xs">Titik peta belum diatur</Text>
                    )}
                    {address.isDefault ? (
                      <Text type="secondary" className="text-xs">Digunakan sebagai alamat utama</Text>
                    ) : (
                      <Button
                        size="small"
                        icon={<StarOutlined />}
                        loading={defaultingId === address.id}
                        onClick={() => void onSetDefault(address)}
                      >
                        Jadikan Utama
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DashboardSectionCard>

      <Modal
        title={editing ? "Ubah Alamat" : "Tambah Alamat"}
        open={modalOpen}
        okText={editing ? "Simpan Perubahan" : "Tambah Alamat"}
        cancelText="Batal"
        confirmLoading={saving}
        centered
        width="min(760px, calc(100vw - 24px))"
        styles={{ body: { maxHeight: "min(72vh, 620px)", overflowY: "auto" } }}
        onCancel={() => setModalOpen(false)}
        onOk={() => void form.submit()}
      >
        <Form
          form={form}
          layout="vertical"
          disabled={saving}
          onFinish={(values) => void onSubmit(values)}
          className="[&_.ant-form-item]:mb-4 [&_.ant-form-item-label]:pb-1"
        >
          <div className="mb-4 text-sm font-semibold text-slate-800">Informasi Penerima</div>
          <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
            <Form.Item
              name="label"
              label="Label alamat"
              rules={[{ required: true, message: "Label wajib diisi" }]}
            >
              <Input placeholder="Contoh: Rumah" />
            </Form.Item>
            <Form.Item
              name="recipientName"
              label="Nama penerima"
              rules={[{ required: true, message: "Nama penerima wajib diisi" }]}
            >
              <Input placeholder="Nama penerima" />
            </Form.Item>
            <Form.Item
              name="phone"
              label="Nomor HP/WA"
              rules={[
                { required: true, message: "Nomor HP/WA wajib diisi" },
                { pattern: /^[0-9+()\-\s]{8,30}$/, message: "Nomor HP/WA tidak valid" },
              ]}
            >
              <Input placeholder="Contoh: 081234567890" />
            </Form.Item>
            <Form.Item name="isDefault" label="Jadikan alamat utama" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>

          <div className="mb-4 mt-2 border-t border-slate-100 pt-4 text-sm font-semibold text-slate-800">
            Detail Alamat
          </div>
          <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
            <Form.Item
              name="addressLine"
              label="Alamat lengkap"
              className="md:col-span-2"
              rules={[
                { required: true, message: "Alamat lengkap wajib diisi" },
                { min: 5, message: "Alamat lengkap minimal 5 karakter" },
              ]}
            >
              <Input placeholder="Nama jalan, nomor rumah, dan patokan" />
            </Form.Item>
            <Form.Item name="rt" label="RT">
              <Input placeholder="RT" />
            </Form.Item>
            <Form.Item name="rw" label="RW">
              <Input placeholder="RW" />
            </Form.Item>
            <Form.Item name="kelurahan" label="Kelurahan">
              <Input placeholder="Kelurahan" />
            </Form.Item>
            <Form.Item name="kecamatan" label="Kecamatan">
              <Input placeholder="Kecamatan" />
            </Form.Item>
            <Form.Item name="kota" label="Kota">
              <Input placeholder="Kota" />
            </Form.Item>
            <Form.Item name="provinsi" label="Provinsi">
              <Input placeholder="Provinsi" />
            </Form.Item>
            <Form.Item name="postalCode" label="Kode pos">
              <Input placeholder="Kode pos" />
            </Form.Item>
            <Form.Item name="note" label="Catatan" className="md:col-span-2">
              <Input.TextArea rows={2} placeholder="Catatan tambahan untuk alamat ini" />
            </Form.Item>
          </div>

          <div className="mb-3 mt-2 border-t border-slate-100 pt-4 text-sm font-semibold text-slate-800">
            Titik Lokasi
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <Text strong className="text-sm text-slate-700">Peta Lokasi</Text>
              <Text className="text-xs text-slate-500">Klik peta untuk menentukan titik lokasi.</Text>
            </div>
            <MapPicker
              latitude={watchedLatitude ?? null}
              longitude={watchedLongitude ?? null}
              zoom={watchedZoom ?? undefined}
              onChange={handleMapChange}
            />
            <div className="mt-3 grid grid-cols-1 gap-x-4 md:grid-cols-2">
              <Form.Item
                name="latitude"
                label="Latitude"
                dependencies={["latitude", "longitude"]}
                rules={coordinateRules}
              >
                <InputNumber min={-90} max={90} step="0.000001" placeholder="-6.200000" className="!w-full" />
              </Form.Item>
              <Form.Item
                name="longitude"
                label="Longitude"
                dependencies={["latitude", "longitude"]}
                rules={coordinateRules}
              >
                <InputNumber min={-180} max={180} step="0.000001" placeholder="106.800000" className="!w-full" />
              </Form.Item>
            </div>
            <Form.Item name="mapUrl" label="Tautan peta">
              <Input readOnly placeholder="Tautan akan diisi otomatis" />
            </Form.Item>
            <Form.Item name="zoom" hidden>
              <InputNumber />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
