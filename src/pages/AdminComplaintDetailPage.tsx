import { useEffect, useState, type CSSProperties } from "react";
import {
  Alert,
  App,
  Button,
  Empty,
  Form,
  Image,
  Input,
  Select,
  Skeleton,
  Steps,
  Tag,
  Typography,
} from "antd";
import {
  CheckCircleFilled,
  ClockCircleOutlined,
  FileImageOutlined,
  ShoppingOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  getAdminComplaint,
  resolveComplaint,
  type Complaint,
  type ComplaintCategory,
  type ComplaintResolution,
  type ComplaintStatus,
  type ResolveComplaintInput,
} from "../api/complaints";
import { getAdminOrder } from "../api/cartOrdersApi";
import type { DeliveryAddressSnapshot, Order } from "../api/cartOrders";
import { getErrorMessage } from "../api/client";
import { ComplaintEvidenceImage } from "../components/complaints/ComplaintEvidenceImage";
import {
  DashboardInfoRow,
  DashboardPageHeader,
  DashboardSectionCard,
} from "../components/dashboard/ui";
import { statusColor, statusLabel } from "../components/orders/orderStatus";
import { useAuth } from "../contexts/AuthContext";
import { formatDateTime, formatRupiah } from "../utils/format";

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

const RESOLUTION_OPTIONS: { value: ComplaintResolution; label: string }[] = [
  { value: "SELESAIKAN", label: "Selesaikan pesanan" },
  { value: "KIRIM_ULANG", label: "Kirim ulang barang" },
  { value: "BATALKAN_REFUND", label: "Batalkan & refund manual" },
];

const RESOLUTION_LABELS: Record<ComplaintResolution, string> = {
  SELESAIKAN: "Pesanan diselesaikan",
  KIRIM_ULANG: "Barang dikirim ulang",
  BATALKAN_REFUND: "Pesanan dibatalkan & refund manual",
};

function formatBytes(value: number) {
  if (!value || value <= 0) return "-";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function addressText(address: DeliveryAddressSnapshot | null | undefined) {
  if (!address) return "Alamat pengantaran belum tersedia.";
  return [
    address.addressLine,
    [address.rt && `RT ${address.rt}`, address.rw && `RW ${address.rw}`].filter(Boolean).join(" "),
    [address.kelurahan, address.kecamatan, address.kota, address.provinsi, address.postalCode].filter(Boolean).join(", "),
  ].filter(Boolean).join(", ") || "Alamat pengantaran belum lengkap.";
}

function ComplaintBadge({ status }: { status: ComplaintStatus }) {
  const resolved = status === "RESOLVED";
  return (
    <Tag
      className="!m-0 !rounded-full !px-3"
      color={resolved ? "success" : "warning"}
      icon={resolved ? <CheckCircleFilled /> : <ClockCircleOutlined />}
    >
      {resolved ? "Selesai ditangani" : "Menunggu ditangani"}
    </Tag>
  );
}

export function AdminComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);
  const [resolutionForm] = Form.useForm<ResolveComplaintInput>();

  async function load() {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getAdminComplaint(id);
      setComplaint(data);
      setError(null);
      try {
        setOrder(await getAdminOrder(data.orderId));
      } catch {
        setOrder(null);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Laporan tidak ditemukan"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function handleResolve(values: ResolveComplaintInput) {
    if (!complaint) return;
    setResolving(true);
    try {
      const updated = await resolveComplaint(complaint.id, {
        resolution: values.resolution,
        note: values.note.trim(),
      });
      setComplaint(updated);
      resolutionForm.resetFields();
      try {
        setOrder(await getAdminOrder(updated.orderId));
      } catch {
        setOrder(null);
      }
      message.success("Penanganan laporan berhasil disimpan");
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal menyimpan penanganan"));
    } finally {
      setResolving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton active paragraph={{ rows: 2 }} />
        <DashboardSectionCard><Skeleton active paragraph={{ rows: 8 }} /></DashboardSectionCard>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <Alert
        type="error"
        showIcon
        message={error || "Laporan tidak ditemukan"}
        action={
          <Link to="/admin/komplain">
            <Button>Kembali ke Daftar Laporan</Button>
          </Link>
        }
      />
    );
  }

  const resolved = complaint.status === "RESOLVED";
  const isOpen = !resolved;

  return (
    <div className="space-y-5">
      <DashboardPageHeader
        title="Detail Laporan"
        description={`Invoice ${complaint.invoiceNumber ?? "-"} · Dibuat ${formatDateTime(complaint.createdAt)}`}
        onBack={() => navigate("/admin/komplain")}
        backLabel="Kembali ke daftar laporan"
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Tag style={CATEGORY_STYLES[complaint.category]} className="!m-0 !rounded-full !px-3">
              {CATEGORY_LABELS[complaint.category]}
            </Tag>
            <ComplaintBadge status={complaint.status} />
          </div>
        }
      />

      {!isAdmin ? (
        <Alert
          type="info"
          showIcon
          message="Mode baca saja (Pimpinan)"
          description="Anda dapat meninjau laporan dan bukti, namun penanganan hanya dapat dicatat oleh admin."
        />
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <DashboardSectionCard bodyPadding={0}>
            <div
              className={`flex items-start gap-4 rounded-xl border-l-4 p-5 ${
                isOpen ? "border-l-[#FFB800] bg-[#FFB800]/5" : "border-l-[#2E7D32] bg-[#2E7D32]/5"
              }`}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  isOpen ? "bg-[#FFB800]/15 text-[#8A6100]" : "bg-[#2E7D32]/10 text-[#2E7D32]"
                } text-xl`}
              >
                {isOpen ? <WarningOutlined /> : <CheckCircleFilled />}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">
                  {isOpen ? "Laporan sedang menunggu penanganan" : "Laporan sudah ditangani"}
                </div>
                <div className="mt-1 text-sm leading-relaxed text-slate-600">
                  {isOpen
                    ? "Pembeli tidak dapat menyelesaikan pesanan sampai laporan ini ditangani. Periksa bukti dan catat tindakan admin."
                    : `Penanganan dicatat${complaint.resolvedAt ? ` pada ${formatDateTime(complaint.resolvedAt)}` : ""}. Pembeli dapat melanjutkan status pesanan.`}
                </div>
              </div>
            </div>
          </DashboardSectionCard>

          <DashboardSectionCard title="Ringkasan Laporan" description="Informasi laporan dan pesanan yang terkait.">
            <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              <DashboardInfoRow label="ID laporan" value={complaint.id} />
              <DashboardInfoRow
                label="Invoice"
                value={
                  <Link to={`/admin/pesanan/${complaint.orderId}`} className="text-[#0B5ED7]">
                    {complaint.invoiceNumber ?? complaint.orderId}
                  </Link>
                }
              />
              <DashboardInfoRow label="Pembeli" value={complaint.buyerName ?? "-"} />
              <DashboardInfoRow label="Telepon" value={complaint.buyerPhone ?? "-"} />
              <DashboardInfoRow label="Kategori" value={CATEGORY_LABELS[complaint.category]} />
              <DashboardInfoRow label="Status" value={<ComplaintBadge status={complaint.status} />} />
              {order?.status ? (
                <DashboardInfoRow
                  label="Status pesanan"
                  value={<Tag color={statusColor(order.status)}>{statusLabel(order.status)}</Tag>}
                />
              ) : null}
              <DashboardInfoRow label="Waktu dibuat" value={formatDateTime(complaint.createdAt)} />
              <DashboardInfoRow label="Terakhir diperbarui" value={formatDateTime(complaint.updatedAt)} />
              <DashboardInfoRow label="Diperiksa oleh" value={complaint.reviewedBy ?? "-"} />
            </div>
          </DashboardSectionCard>

          <DashboardSectionCard title="Deskripsi Pembeli" description="Kronologi singkat yang disampaikan pembeli.">
            <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm leading-relaxed text-slate-700">
              {complaint.description}
            </div>
          </DashboardSectionCard>

          <DashboardSectionCard
            title="Bukti Gambar"
            description={`${complaint.evidence.length} berkas gambar dari pembeli`}
          >
            {complaint.evidence.length > 0 ? (
              <Image.PreviewGroup>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {complaint.evidence.map((evidence, index) => (
                    <div
                      key={`${evidence.imageKey}-${index}`}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <ComplaintEvidenceImage
                        src={evidence.imageUrl}
                        alt={evidence.originalName ?? `Bukti ${index + 1}`}
                        height={180}
                      />
                      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-3 py-2">
                        <Text className="min-w-0 truncate text-xs text-slate-600" title={evidence.originalName ?? undefined}>
                          {evidence.originalName ?? `Bukti ${index + 1}`}
                        </Text>
                        <Text type="secondary" className="shrink-0 text-[11px]">
                          {formatBytes(evidence.size)}
                        </Text>
                      </div>
                    </div>
                  ))}
                </div>
              </Image.PreviewGroup>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Belum ada bukti gambar" />
            )}
          </DashboardSectionCard>

          <DashboardSectionCard title="Penanganan" description="Alur peninjauan dan tindakan laporan pembeli.">
            <Steps
              direction="vertical"
              size="small"
              current={resolved ? 2 : 1}
              items={[
                {
                  title: "Laporan dibuat",
                  description: formatDateTime(complaint.createdAt),
                },
                {
                  title: resolved ? "Laporan ditangani admin" : "Menunggu penanganan admin",
                  description: complaint.reviewedAt ? formatDateTime(complaint.reviewedAt) : "Belum ditinjau",
                },
                {
                  title: "Laporan selesai",
                  description: complaint.resolvedAt ? formatDateTime(complaint.resolvedAt) : "Menunggu penyelesaian",
                },
              ]}
            />

            {complaint.resolution ? (
              <div className="mt-5 space-y-3">
                <DashboardInfoRow label="Tindakan" value={RESOLUTION_LABELS[complaint.resolution]} />
                {complaint.resolutionNote ? (
                  <Alert
                    type="success"
                    showIcon
                    message="Catatan penanganan"
                    description={complaint.resolutionNote}
                  />
                ) : null}
              </div>
            ) : null}

            {isOpen && isAdmin ? (
              <Form<ResolveComplaintInput>
                form={resolutionForm}
                layout="vertical"
                requiredMark={false}
                initialValues={{ resolution: "SELESAIKAN" }}
                onFinish={(values) => void handleResolve(values)}
                className="mt-6 border-t border-slate-100 pt-5 [&_.ant-form-item]:mb-4 [&_.ant-form-item-label]:pb-1"
              >
                <Text className="mb-3 block text-sm font-semibold text-slate-800">Catat Penanganan</Text>
                <Form.Item
                  name="resolution"
                  label="Tindakan"
                  rules={[{ required: true, message: "Pilih tindakan" }]}
                >
                  <Select options={RESOLUTION_OPTIONS} />
                </Form.Item>
                <Form.Item
                  name="note"
                  label="Catatan"
                  rules={[
                    {
                      validator: (_, value: string) =>
                        value?.trim().length >= 10
                          ? Promise.resolve()
                          : Promise.reject(new Error("Catatan minimal 10 karakter")),
                    },
                    { max: 2000, message: "Catatan maksimal 2000 karakter" },
                  ]}
                >
                  <Input.TextArea
                    rows={4}
                    maxLength={2000}
                    showCount
                    placeholder="Tuliskan catatan penanganan (minimal 10 karakter)"
                  />
                </Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={resolving}
                  className="!bg-[#0B5ED7] !border-[#0B5ED7]"
                >
                  Simpan penanganan
                </Button>
              </Form>
            ) : null}

            {isOpen && !isAdmin ? (
              <Alert
                className="mt-5"
                type="info"
                showIcon
                message="Penanganan laporan hanya dapat dicatat oleh admin."
              />
            ) : null}
          </DashboardSectionCard>
        </div>

        <div className="space-y-5">
          <DashboardSectionCard title="Pesanan Terkait" description="Ringkasan pesanan yang dilaporkan pembeli.">
            {order ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg text-[#0B5ED7]">
                    <ShoppingOutlined />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">{order.invoiceNumber}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Tag color={statusColor(order.status)} className="!m-0 !text-[11px]">
                        {statusLabel(order.status)}
                      </Tag>
                      <Text type="secondary" className="text-xs">{formatDateTime(order.createdAt)}</Text>
                    </div>
                  </div>
                </div>
                <DashboardInfoRow label="Total pesanan" value={formatRupiah(order.total)} />
                <DashboardInfoRow label="Sudah dibayar" value={formatRupiah(order.paidAmount || 0)} />
                <DashboardInfoRow label="Metode bayar" value={order.paymentMethod || "-"} />
                <DashboardInfoRow label="Diantar" value={order.deliveredAt ? formatDateTime(order.deliveredAt) : "-"} />
                <DashboardInfoRow label="Alamat pengantaran" value={addressText(order.deliveryAddressSnapshot)} />
                {order.deliveryAddressSnapshot?.mapUrl ? (
                  <a
                    href={String(order.deliveryAddressSnapshot.mapUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0B5ED7] hover:underline"
                  >
                    <FileImageOutlined />
                    Lihat titik di peta
                  </a>
                ) : null}
              </div>
            ) : (
              <Text type="secondary">Detail pesanan tidak dapat dimuat.</Text>
            )}
          </DashboardSectionCard>

          <DashboardSectionCard title="Aksi Cepat">
            <div className="flex flex-col gap-2 text-sm">
              <Link
                to={`/admin/pesanan/${complaint.orderId}`}
                className="rounded-lg px-3 py-2 text-[#0B5ED7] transition hover:bg-blue-50"
              >
                Buka Detail Pesanan
              </Link>
              <Link
                to="/admin/komplain"
                className="rounded-lg px-3 py-2 text-[#0B5ED7] transition hover:bg-blue-50"
              >
                Kembali ke Daftar Laporan
              </Link>
            </div>
          </DashboardSectionCard>

          <DashboardSectionCard title="Identitas Laporan">
            <DashboardInfoRow label="ID laporan" value={complaint.id} />
            <DashboardInfoRow label="ID pesanan" value={complaint.orderId} />
            <DashboardInfoRow label="Diperiksa oleh" value={complaint.reviewedBy ?? "-"} />
            <DashboardInfoRow label="Dibuat" value={formatDateTime(complaint.createdAt)} />
            <DashboardInfoRow label="Diperbarui" value={formatDateTime(complaint.updatedAt)} />
          </DashboardSectionCard>
        </div>
      </div>
    </div>
  );
}
