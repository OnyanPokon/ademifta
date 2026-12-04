import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Alert, App, Button, Descriptions, Image, Input, Select, Skeleton, Tag, Typography,
} from "antd";
import { useAuth } from "../contexts/AuthContext";
import {
  adminSyncOrderPayment, advanceOrderStatus, cancelPaidOrder, getAdminOrder, markReviewHandled,
  recordSettlement, downloadOrderDocument,
} from "../api/cartOrdersApi";
import type { Order, OrderStatus, SettlementMethod } from "../api/cartOrders";
import { getErrorMessage } from "../api/client";
import { OrderTimeline } from "../components/orders/OrderTimeline";
import { ORDER_STATUS_LABELS, statusColor } from "../components/orders/orderStatus";
import { resolveComplaint } from "../api/complaints";
import type { ComplaintResolution } from "../api/complaints";
import { ComplaintEvidenceImage } from "../components/complaints/ComplaintEvidenceImage";
import { DashboardPageHeader, DashboardSectionCard } from "../components/dashboard/ui";
import { formatDateTime, formatRupiah, formatWib } from "../utils/format";

const { Text, Paragraph } = Typography;

function PanelDivider({ children }: { children?: ReactNode }) {
  return (
    <div className="mb-3 mt-4 border-t border-slate-100 pt-4">
      {children ? <Text className="text-sm font-semibold text-slate-700">{children}</Text> : null}
    </div>
  );
}

function addressText(address: any) {
  if (!address) return "Alamat pengantaran belum tersedia.";
  return [
    address.addressLine,
    [address.rt && `RT ${address.rt}`, address.rw && `RW ${address.rw}`].filter(Boolean).join(" "),
    [address.kelurahan, address.kecamatan, address.kota, address.provinsi, address.postalCode].filter(Boolean).join(", "),
  ].filter(Boolean).join(", ") || "Alamat pengantaran belum lengkap.";
}

function toLocalInput(value: Date) {
  const offset = value.getTimezoneOffset() * 60_000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 16);
}

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { message } = App.useApp();
  const readOnly = user?.role === "pimpinan";
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<OrderStatus | undefined>();
  const [statusNote, setStatusNote] = useState("");
  const [settleMethod, setSettleMethod] = useState<SettlementMethod>("TUNAI");
  const [settleNote, setSettleNote] = useState("");
  const [handoverAt, setHandoverAt] = useState(() => toLocalInput(new Date()));
  const [officerName, setOfficerName] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [reviewResolution, setReviewResolution] = useState("");
  const [complaintResolution, setComplaintResolution] = useState<ComplaintResolution>("SELESAIKAN");
  const [complaintNote, setComplaintNote] = useState("");

  async function load() {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getAdminOrder(id);
      setOrder(data);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, "Pesanan tidak ditemukan"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    setStatusTarget(undefined);
    setStatusNote("");
    setCancelReason("");
    setReviewResolution("");
    setSettleNote("");
    setOfficerName("");
  }, [order?.id, order?.status]);

  async function run(action: () => Promise<Order>, success: string) {
    setActing(true);
    try {
      setOrder(await action());
      message.success(success);
    } catch (e) {
      message.error(getErrorMessage(e, "Aksi gagal dilakukan"));
    } finally {
      setActing(false);
    }
  }

  async function handleDownload(docId: string, fileName: string) {
    if (!order) return;
    try {
      await downloadOrderDocument(order.id, docId, fileName);
    } catch (e) {
      message.error(getErrorMessage(e, "Gagal mengunduh PDF"));
    }
  }

  async function handleResolveComplaint() {
    if (!order?.complaint) return;
    setActing(true);
    try {
      await resolveComplaint(order.complaint.id, { resolution: complaintResolution, note: complaintNote.trim() });
      message.success("Laporan ditangani");
      await load();
    } catch (e) {
      message.error(getErrorMessage(e, "Gagal menangani laporan"));
    } finally {
      setActing(false);
    }
  }

  if (loading) return <div className="space-y-4"><Skeleton active paragraph={{ rows: 10 }} /></div>;
  if (error || !order) {
    return (
      <div className="space-y-4">
        <Alert type="error" showIcon message={error || "Pesanan tidak ditemukan"} action={<Link to="/admin/pesanan"><Button>Kembali ke Daftar</Button></Link>} />
      </div>
    );
  }

  const isService = order.kind === "SERVICE";
  const isDpOrder = isService && order.dpAmount > 0;
  const canMarkDelivered = !isService && ["DIBAYAR", "DIPROSES", "SIAP_DIAMBIL"].includes(order.status);
  const canSettle = isDpOrder && order.status === "SIAP_DIAMBIL_SERAH_TERIMA";
  const canCancel = order.cancellableByAdmin;
  const canHandleReview = order.paymentReviewFlag && !order.paymentReviewHandled;
  const docs = order.documents ?? [];

  return (
    <div className="space-y-4">
      <DashboardPageHeader
        title="Detail Pesanan"
        onBack={() => navigate("/admin/pesanan")}
        backLabel="Kembali ke daftar pesanan"
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Text type="secondary">{order.invoiceNumber}</Text>
            <Tag color={statusColor(order.status)}>{order.statusLabel}</Tag>
            <Tag color={isService ? "blue" : "default"}>{isService ? "JASA" : "PRODUK"}</Tag>
            {order.paymentReviewFlag ? <Tag color={order.paymentReviewHandled ? "gold" : "red"}>{order.paymentReviewHandled ? "Peninjauan ditangani" : "Perlu peninjauan"}</Tag> : null}
            {order.manualRefundFlag ? <Tag color="red">Refund manual</Tag> : null}
          </div>
        }
      />

      {readOnly ? (
        <Alert type="info" showIcon message="Mode baca saja (Pimpinan)" description="Anda dapat melihat detail, identitas pembeli, dan PDF, namun tidak dapat melakukan aksi operasional." />
      ) : null}
      {order.paymentReviewFlag && !order.paymentReviewHandled ? (
        <Alert type="error" showIcon message="Perlu peninjauan/refund manual" description={order.paymentReviewNote || "Pembayaran terindikasi sukses di gateway namun status lokal perlu ditinjau."} />
      ) : null}
      {order.paymentReviewHandled ? (
        <Alert type="success" showIcon message="Peninjauan sudah ditangani" description={order.paymentReviewResolution || "-"} />
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {!readOnly ? (
            <DashboardSectionCard title="Kelola Operasional">
              <div className="mb-3">
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="Status saat ini"><Tag color={statusColor(order.status)}>{order.statusLabel}</Tag></Descriptions.Item>
                  <Descriptions.Item label="Transisi tersedia">
                    {order.allowedTransitions.length > 0
                      ? order.allowedTransitions.map((status) => <Tag key={status} color={statusColor(status)}>{ORDER_STATUS_LABELS[status]}</Tag>)
                      : <Text type="secondary">Tidak ada transisi lanjutan</Text>}
                  </Descriptions.Item>
                </Descriptions>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button loading={acting} onClick={() => run(() => adminSyncOrderPayment(order.id), "Status pembayaran disinkronkan")}>Cek & Sinkronkan Pembayaran</Button>
                {canMarkDelivered ? (
                  <Button
                    type="primary"
                    loading={acting}
                    onClick={() => run(
                      () => advanceOrderStatus(order.id, { status: "DIANTAR", note: "Petugas menandai pesanan sedang diantar" }),
                      "Pesanan ditandai sedang diantar",
                    )}
                  >
                    Tandai Sudah Diantar
                  </Button>
                ) : null}
              </div>
              {order.allowedTransitions.length > 0 ? (
                <>
                  <PanelDivider>Ubah Status</PanelDivider>
                  <div className="flex w-full flex-col gap-2">
                    <Select
                      allowClear
                      placeholder="Pilih status tujuan"
                      value={statusTarget}
                      onChange={setStatusTarget}
                      options={order.allowedTransitions.map((status) => ({ value: status, label: ORDER_STATUS_LABELS[status] }))}
                    />
                    <Input.TextArea rows={2} placeholder="Catatan opsional" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} />
                    <Button
                      type="primary"
                      loading={acting}
                      disabled={!statusTarget}
                      onClick={() => run(
                        () => advanceOrderStatus(order.id, { status: statusTarget!, note: statusNote.trim() || undefined }),
                        "Status pesanan diperbarui",
                      )}
                    >
                      Terapkan Transisi
                    </Button>
                  </div>
                </>
              ) : null}
              {canSettle ? (
                <>
                  <PanelDivider>Catat Pelunasan Sisa</PanelDivider>
                  <div className="flex w-full flex-col gap-3">
                    <Alert
                      type="info"
                      showIcon
                      message="Pelunasan offline & tanda tangan fisik"
                      description="Verifikasi PDF DP pembeli, terima pelunasan, tandatangani fisik PDF DP, lalu catat pelunasan di sini. Sistem tidak menerbitkan PDF pelunasan baru."
                    />
                    <Input addonBefore="Sisa tagihan" value={formatRupiah(order.remainingAmount)} readOnly />
                    <Select
                      value={settleMethod}
                      onChange={setSettleMethod}
                      options={[{ value: "TUNAI", label: "Tunai" }, { value: "TRANSFER_LAIN", label: "Transfer lain" }]}
                    />
                    <Input type="datetime-local" value={handoverAt} onChange={(e) => setHandoverAt(e.target.value)} />
                    <Input placeholder="Nama petugas (opsional)" value={officerName} onChange={(e) => setOfficerName(e.target.value)} />
                    <Input.TextArea rows={2} placeholder="Catatan pelunasan (opsional)" value={settleNote} onChange={(e) => setSettleNote(e.target.value)} />
                    <Button
                      type="primary"
                      loading={acting}
                      onClick={() => run(
                        () => recordSettlement(order.id, {
                          amount: order.remainingAmount,
                          method: settleMethod,
                          note: settleNote.trim() || undefined,
                          handoverAt,
                          officerName: officerName.trim() || undefined,
                        }),
                        "Pelunasan tercatat; menunggu konfirmasi selesai dari pembeli",
                      )}
                    >
                      Catat Pelunasan & Selesaikan
                    </Button>
                  </div>
                </>
              ) : null}
              {canCancel ? (
                <>
                  <PanelDivider>Pembatalan Pascabayar</PanelDivider>
                  <Alert type="warning" showIcon message="Refund di luar sistem" description="Pembatalan menandai order untuk peninjauan/refund manual. Stok/slot dilepas kembali." />
                  <div className="mt-3 flex w-full flex-col gap-2">
                    <Input.TextArea rows={2} placeholder="Alasan pembatalan (wajib)" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
                    <Button
                      danger
                      loading={acting}
                      disabled={cancelReason.trim().length < 3}
                      onClick={() => run(() => cancelPaidOrder(order.id, cancelReason.trim()), "Pesanan dibatalkan dan ditandai untuk refund manual")}
                    >
                      Batalkan Pesanan
                    </Button>
                  </div>
                </>
              ) : null}
              {canHandleReview ? (
                <>
                  <PanelDivider>Tandai Penanganan</PanelDivider>
                  <div className="flex w-full flex-col gap-2">
                    <Input.TextArea rows={2} placeholder="Catatan penanganan (wajib)" value={reviewResolution} onChange={(e) => setReviewResolution(e.target.value)} />
                    <Button
                      loading={acting}
                      disabled={reviewResolution.trim().length < 3}
                      onClick={() => run(() => markReviewHandled(order.id, reviewResolution.trim()), "Penanganan peninjauan tercatat")}
                    >
                      Tandai Ditangani
                    </Button>
                  </div>
                </>
              ) : null}
            </DashboardSectionCard>
          ) : null}

          <DashboardSectionCard title="Riwayat Proses">
            <OrderTimeline events={order.events} />
          </DashboardSectionCard>

          <DashboardSectionCard title="Item Pesanan">
            <div className="flex w-full flex-col gap-2">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-3">
                  <Text>{item.serviceNameSnapshot || item.productNameSnapshot || "Item pesanan"}{item.variantNameSnapshot ? ` (${item.variantNameSnapshot})` : ""}</Text>
                  <Text strong>{formatRupiah(item.lineTotal)}</Text>
                </div>
              ))}
            </div>
          </DashboardSectionCard>

          <DashboardSectionCard title="Pembayaran & Dokumen">
            {docs.length > 0 ? (
              <div className="flex w-full flex-col gap-2">
                {docs.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between gap-3">
                    <Text>{doc.fileName} <Text type="secondary">({formatDateTime(doc.generatedAt)})</Text></Text>
                    <Button type="link" onClick={() => handleDownload(doc.id, doc.fileName)}>Unduh PDF</Button>
                  </div>
                ))}
              </div>
            ) : <Text type="secondary">Belum ada dokumen pembayaran.</Text>}
          </DashboardSectionCard>

          {isService ? (
            <DashboardSectionCard title="Instruksi Serah Terima">
              <Alert type="info" showIcon message="Serah terima di kantor BUMDes" description={
                <div>
                  <Paragraph className="mb-1!"><strong>{order.pickupOfficeName || "Kantor BUMDes"}</strong></Paragraph>
                  <Paragraph className="mb-1!">{order.pickupOfficeAddress || "Alamat kantor BUMDes belum diatur."}</Paragraph>
                  <Paragraph className="mb-0!">Jam operasional: {order.pickupHours || "-"}</Paragraph>
                </div>
              } />
            </DashboardSectionCard>
          ) : (
            <DashboardSectionCard title="Alamat Pengantaran">
              <Alert type="info" showIcon message={
                `${order.deliveryAddressSnapshot?.recipientName || order.buyerNameSnapshot || "Pembeli"} · ${order.deliveryAddressSnapshot?.phone || order.buyerPhoneSnapshot || "-"}`
              } description={
                <div>
                  <Paragraph className="mb-1!">{addressText(order.deliveryAddressSnapshot)}</Paragraph>
                  {order.deliveryAddressSnapshot?.mapUrl ? <Paragraph className="mb-1!"><a href={String(order.deliveryAddressSnapshot.mapUrl)} target="_blank" rel="noreferrer">Lihat titik di peta</a></Paragraph> : null}
                  {order.deliveredAt ? <Paragraph className="mb-0!">Diantar: {formatWib(order.deliveredAt)}</Paragraph> : null}
                </div>
              } />
            </DashboardSectionCard>
          )}

          {order.complaint ? (
            <DashboardSectionCard title="Laporan Pembeli">
              <Alert
                type={order.complaint.status === "OPEN" ? "warning" : "success"}
                showIcon
                message={`${order.complaint.category} · ${order.complaint.status === "OPEN" ? "Menunggu penanganan" : "Sudah ditangani"}`}
                description={order.complaint.description}
              />
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {order.complaint.evidence.length > 0 ? (
                  <Image.PreviewGroup>
                    {order.complaint.evidence.map((item, index) => (
                      <div
                        key={`${item.imageKey}-${index}`}
                        className="h-16 w-16 overflow-hidden rounded-lg border border-slate-200"
                      >
                        <ComplaintEvidenceImage
                          src={item.imageUrl}
                          alt={item.originalName || "Bukti laporan"}
                          height={64}
                        />
                      </div>
                    ))}
                  </Image.PreviewGroup>
                ) : null}
                <Link to={`/admin/komplain/${order.complaint.id}`}>
                  <Button size="small">Lihat Detail Laporan</Button>
                </Link>
              </div>
              {!readOnly && order.complaint.status === "OPEN" ? (
                <>
                  <PanelDivider>Tangani Laporan</PanelDivider>
                  <div className="flex w-full flex-col gap-2">
                    <Select
                      value={complaintResolution}
                      onChange={setComplaintResolution}
                      options={[
                        { value: "SELESAIKAN", label: "Selesaikan pesanan" },
                        { value: "KIRIM_ULANG", label: "Kirim ulang" },
                        { value: "BATALKAN_REFUND", label: "Batalkan & refund manual" },
                      ]}
                    />
                    <Input.TextArea rows={3} placeholder="Catatan penanganan (minimal 10 karakter)" value={complaintNote} onChange={(e) => setComplaintNote(e.target.value)} />
                    <Button
                      type="primary"
                      loading={acting}
                      disabled={complaintNote.trim().length < 10}
                      onClick={handleResolveComplaint}
                    >
                      Simpan Penanganan
                    </Button>
                  </div>
                </>
              ) : null}
              {order.complaint.resolutionNote ? (
                <Paragraph className="mt-3 mb-0! text-sm text-slate-500">Catatan: {order.complaint.resolutionNote}</Paragraph>
              ) : null}
            </DashboardSectionCard>
          ) : null}
        </div>

        <div className="space-y-4">
          <DashboardSectionCard title="Ringkasan">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Invoice">{order.invoiceNumber}</Descriptions.Item>
              <Descriptions.Item label="Pembeli">{order.buyerName || order.buyerNameSnapshot || "-"}</Descriptions.Item>
              <Descriptions.Item label="No. HP">{order.buyerPhone || order.buyerPhoneSnapshot || "-"}</Descriptions.Item>
              <Descriptions.Item label="Status"><Tag color={statusColor(order.status)}>{order.statusLabel}</Tag></Descriptions.Item>
              <Descriptions.Item label="Dibuat">{formatDateTime(order.createdAt)}</Descriptions.Item>
              <Descriptions.Item label="Dibayar">{formatDateTime(order.paidAt)}</Descriptions.Item>
              <Descriptions.Item label="Selesai">{formatDateTime(order.completedAt)}</Descriptions.Item>
              <Descriptions.Item label="Metode bayar">{order.paymentMethod || "-"}</Descriptions.Item>
              <Descriptions.Item label="Referensi">{order.paymentReference || "-"}</Descriptions.Item>
              {order.cancellationReason ? <Descriptions.Item label="Alasan batal">{order.cancellationReason}</Descriptions.Item> : null}
            </Descriptions>
            <PanelDivider />
            <div className="flex flex-col gap-2">
              <div className="flex justify-between"><Text strong>Total</Text><Text strong>{formatRupiah(order.total)}</Text></div>
              <div className="flex justify-between"><Text type="secondary">Dibayar</Text><Text>{formatRupiah(order.paidAmount)}</Text></div>
              {order.dpAmount > 0 ? <div className="flex justify-between"><Text type="secondary">DP</Text><Text>{formatRupiah(order.dpAmount)}</Text></div> : null}
              {order.remainingAmount > 0 ? <div className="flex justify-between"><Text type="secondary">Sisa</Text><Text type="warning">{formatRupiah(order.remainingAmount)}</Text></div> : null}
            </div>
            {order.settlement ? (
              <>
                <PanelDivider>Pelunasan Tercatat</PanelDivider>
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="Nominal">{formatRupiah(order.settlement.amount)}</Descriptions.Item>
                  <Descriptions.Item label="Metode">{order.settlement.method === "TUNAI" ? "Tunai" : "Transfer lain"}</Descriptions.Item>
                  <Descriptions.Item label="Waktu serah terima">{formatWib(order.settlement.handoverAt)}</Descriptions.Item>
                  <Descriptions.Item label="Petugas">{order.settlement.officerName || "-"}</Descriptions.Item>
                  <Descriptions.Item label="Catatan">{order.settlement.note || "-"}</Descriptions.Item>
                </Descriptions>
              </>
            ) : null}
          </DashboardSectionCard>
        </div>
      </div>
    </div>
  );
}
