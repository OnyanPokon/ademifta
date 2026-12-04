import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Alert, App, Button, Modal, Skeleton, Tag, Typography } from "antd";
import {
  CheckCircleFilled,
  ClockCircleOutlined,
  CreditCardOutlined,
  EnvironmentOutlined,
  FilePdfOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  ShoppingOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  getMyOrder,
  expireOrderIfNeeded,
  payOrder,
  syncOrderPayment,
  cancelOrder,
  completeMyOrder,
  downloadOrderDocument,
  getPaymentConfig,
} from "../api/cartOrdersApi";
import type { DeliveryAddressSnapshot, Order, OrderItem } from "../api/cartOrders";
import type { ComplaintCategory } from "../api/complaints";
import { getErrorMessage } from "../api/client";
import { formatWib, isPendingOrderStatus } from "../utils/format";
import { OrderTimeline } from "../components/orders/OrderTimeline";
import { buyerStatusLabel, statusColor } from "../components/orders/orderStatus";
import { ComplaintForm } from "../components/complaints/ComplaintForm";
import { ComplaintEvidenceImage } from "../components/complaints/ComplaintEvidenceImage";
import { OrderReviewPanel } from "../components/reviews/OrderReviewPanel";
import {
  DashboardInfoRow,
  DashboardPageHeader,
  DashboardSectionCard,
} from "../components/dashboard/ui";

const { Text, Paragraph } = Typography;
const rp = (n: number) => `Rp ${Number(n).toLocaleString("id-ID")}`;

const CATEGORY_LABELS: Record<ComplaintCategory, string> = {
  BARANG_TIDAK_DITERIMA: "Barang tidak diterima",
  BARANG_RUSAK: "Barang rusak",
  LAINNYA: "Lainnya",
};

function itemName(item: OrderItem) {
  return item.serviceNameSnapshot ?? item.productNameSnapshot ?? "Item pesanan";
}

function itemImage(item: OrderItem) {
  return item.imageUrlSnapshot ?? item.serviceSnapshot?.imageUrl ?? null;
}

function addressText(address: DeliveryAddressSnapshot | null | undefined) {
  if (!address) return "Alamat pengantaran belum tersedia.";
  return [
    address.addressLine,
    [address.rt && `RT ${address.rt}`, address.rw && `RW ${address.rw}`].filter(Boolean).join(" "),
    [address.kelurahan, address.kecamatan, address.kota, address.provinsi, address.postalCode].filter(Boolean).join(", "),
  ].filter(Boolean).join(", ") || "Alamat pengantaran belum lengkap.";
}

declare global {
  interface Window {
    snap?: { pay: (token: string, opts?: any) => void };
  }
}

let snapPromise: Promise<void> | null = null;

async function loadSnapConfig() {
  try {
    return await getPaymentConfig();
  } catch {
    return {
      env: "sandbox",
      snapUrl: (import.meta as any).env?.VITE_MIDTRANS_SNAP_URL || "https://app.sandbox.midtrans.com/snap/snap.js",
      clientKey: (import.meta as any).env?.VITE_MIDTRANS_CLIENT_KEY || "",
    };
  }
}

async function ensureSnapScript() {
  if (snapPromise) return snapPromise;
  snapPromise = (async () => {
    const config = await loadSnapConfig();
    if (!config.clientKey) throw new Error("Midtrans client key belum dikonfigurasi");
    if (window.snap) return;
    const existing = document.querySelector<HTMLScriptElement>('script[data-midtrans-snap="1"]');
    if (existing) {
      if (existing.dataset.loaded === "1") throw new Error("Gagal memuat Midtrans Snap");
      await new Promise<void>((resolve, reject) => {
        existing.addEventListener("load", () => { existing.dataset.loaded = "1"; resolve(); }, { once: true });
        existing.addEventListener("error", () => reject(new Error("Gagal memuat Midtrans Snap")), { once: true });
      });
    } else {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = config.snapUrl;
        script.async = true;
        script.dataset.midtransSnap = "1";
        script.setAttribute("data-client-key", config.clientKey);
        script.onload = () => { script.dataset.loaded = "1"; resolve(); };
        script.onerror = () => reject(new Error("Gagal memuat Midtrans Snap"));
        document.head.appendChild(script);
      });
    }
    if (!window.snap) throw new Error("Gagal memuat Midtrans Snap");
  })();
  snapPromise.catch(() => { snapPromise = null; });
  return snapPromise;
}

export function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [complaintOpen, setComplaintOpen] = useState(false);

  async function load(sync = false, quietSync = false) {
    if (!id) return;
    if (!order) setLoading(true);
    try {
      let data = await getMyOrder(id);
      if (sync) {
        try {
          data = await syncOrderPayment(id);
        } catch (error) {
          if (!quietSync) message.error(getErrorMessage(error, "Gagal sinkronisasi status"));
        }
      }
      if (isPendingOrderStatus(data.status) && data.expiresAt && new Date(data.expiresAt).getTime() <= Date.now()) {
        data = await expireOrderIfNeeded(id);
      }
      setOrder(data);
      setError(null);
    } catch (error) {
      setError(getErrorMessage(error, "Pesanan tidak ditemukan"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(false); }, [id]);

  async function handlePay() {
    if (!order) return;
    setActing(true);
    try {
      const payment = await payOrder(order.id);
      await ensureSnapScript();
      if (window.snap?.pay && payment.token) {
        window.snap.pay(payment.token, {
          onSuccess: () => { message.success("Pembayaran diterima. Menyinkronkan status..."); load(true); },
          onPending: () => { message.info("Pembayaran pending. Status akan diperbarui."); load(true); },
          onError: (err: any) => { message.error(err?.error_message || "Pembayaran gagal atau dibatalkan."); load(true, true); },
          onClose: () => { load(true, true); },
        });
      } else if (payment.redirectUrl) {
        window.location.href = payment.redirectUrl;
      } else {
        message.error("Metode pembayaran tidak tersedia.");
      }
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal memulai pembayaran"));
    } finally {
      setActing(false);
    }
  }

  async function handleCancel() {
    if (!order) return;
    setActing(true);
    try {
      setOrder(await cancelOrder(order.id));
      message.success("Pesanan dibatalkan.");
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal membatalkan pesanan"));
    } finally {
      setActing(false);
    }
  }

  async function handleComplete() {
    if (!order) return;
    setActing(true);
    try {
      setOrder(await completeMyOrder(order.id));
      message.success(order.kind === "SERVICE" && order.dpAmount > 0 ? "Pelunasan dikonfirmasi. Pesanan selesai." : "Pesanan ditandai selesai.");
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal menyelesaikan pesanan"));
    } finally {
      setActing(false);
    }
  }

  async function handleSync() {
    if (!order) return;
    setActing(true);
    try {
      setOrder(await syncOrderPayment(order.id));
      message.success("Status pembayaran disinkronkan.");
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal sinkronisasi status"));
    } finally {
      setActing(false);
    }
  }

  async function handleDownload(documentId: string, fileName: string) {
    if (!order) return;
    try {
      await downloadOrderDocument(order.id, documentId, fileName);
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal mengunduh PDF"));
    }
  }

  const canPay = order?.status === "MENUNGGU_PEMBAYARAN" || order?.status === "MENUNGGU_PEMBAYARAN_DP";
  const isService = order?.kind === "SERVICE";
  const isDpPending = order?.status === "MENUNGGU_PEMBAYARAN_DP";
  const isDpPaid = order?.status === "DP_DIBAYAR_MENUNGGU_PELUNASAN_DAN_PENANDATANGANAN";
  const complaint = order?.complaint ?? null;
  const hasOpenComplaint = complaint?.status === "OPEN";
  const hasResolvedComplaint = complaint?.status === "RESOLVED";
  const canBuyerComplete = order?.kind === "PRODUCT" && order.status === "DIANTAR"
    ? !hasOpenComplaint
    : order?.kind === "SERVICE" && order.status === "SIAP_DIAMBIL_SERAH_TERIMA";
  const canComplain = order?.kind === "PRODUCT" && order.status === "DIANTAR" && !complaint;
  const displayStatus = hasOpenComplaint
    ? "Sedang Dilaporkan"
    : hasResolvedComplaint
      ? "Laporan Ditangani"
      : order
        ? buyerStatusLabel(order)
        : "-";
  const displayStatusColor = hasOpenComplaint
    ? "red"
    : hasResolvedComplaint
      ? "gold"
      : order
        ? statusColor(order.status)
        : "default";
  const serviceItem = order?.items.find((item) => item.serviceId);
  const documents = order?.documents ?? [];

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton active paragraph={{ rows: 2 }} />
        <DashboardSectionCard><Skeleton active paragraph={{ rows: 10 }} /></DashboardSectionCard>
      </div>
    );
  }

  if (error || !order) {
    return (
      <Alert
        type="error"
        showIcon
        message={error || "Pesanan tidak ditemukan"}
        action={
          <Link to="/pesanan">
            <Button>Ke Pesanan Saya</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <DashboardPageHeader
        title="Detail Pesanan"
        description={`Invoice ${order.invoiceNumber} · ${order.items.length} item · Dibuat ${new Date(order.createdAt).toLocaleString("id-ID")}`}
        onBack={() => navigate("/pesanan")}
        backLabel="Kembali ke pesanan saya"
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Tag color={displayStatusColor}>{displayStatus}</Tag>
            <Tag color={isService ? "blue" : "default"}>{isService ? "JASA" : "PRODUK"}</Tag>
            {order.paymentReviewFlag ? (
              <Tag color={order.paymentReviewHandled ? "gold" : "red"}>
                {order.paymentReviewHandled ? "Peninjauan ditangani" : "Perlu peninjauan"}
              </Tag>
            ) : null}
          </div>
        }
        actions={[
          canPay ? (
            <Button key="pay" type="primary" loading={acting} icon={<CreditCardOutlined />} onClick={handlePay}>
              {isDpPending ? "Bayar DP Sekarang" : "Bayar Sekarang"}
            </Button>
          ) : null,
          canBuyerComplete ? (
            <Button key="complete" type="primary" loading={acting} icon={<CheckCircleFilled />} onClick={handleComplete}>
              {isService && isDpPaid ? "Konfirmasi Pelunasan" : "Konfirmasi Selesai"}
            </Button>
          ) : null,
          <Button key="sync" loading={acting} icon={<ReloadOutlined />} onClick={handleSync}>
            Cek & Sinkronkan Status
          </Button>,
        ].filter(Boolean)}
      />

      {complaint ? (
        <DashboardSectionCard bodyPadding={0}>
          <div
            className={`rounded-xl border-l-4 p-5 ${
              hasOpenComplaint
                ? "border-l-[#E53935] bg-[#E53935]/5"
                : "border-l-[#2E7D32] bg-[#2E7D32]/5"
            }`}
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${
                  hasOpenComplaint
                    ? "bg-[#E53935]/10 text-[#E53935]"
                    : "bg-[#2E7D32]/10 text-[#2E7D32]"
                }`}
              >
                {hasOpenComplaint ? <WarningOutlined /> : <CheckCircleFilled />}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">
                  {hasOpenComplaint
                    ? "Pesanan sedang dalam laporan dan penanganan"
                    : "Laporan pesanan sudah ditangani"}
                </div>
                <div className="mt-1 text-sm leading-relaxed text-slate-600">
                  {hasOpenComplaint
                    ? "Konfirmasi pesanan selesai sedang ditahan sampai admin menangani laporan Anda. Tim BUMDes sedang memeriksa bukti yang Anda kirim."
                    : "Penanganan laporan telah dicatat. Anda dapat melanjutkan konfirmasi pesanan jika statusnya memungkinkan."}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Tag className="!m-0" color={hasOpenComplaint ? "red" : "green"}>
                    {hasOpenComplaint ? "Menunggu penanganan" : "Selesai ditangani"}
                  </Tag>
                  <Tag className="!m-0" color="blue">{CATEGORY_LABELS[complaint.category]}</Tag>
                  <Text type="secondary" className="text-xs">
                    Dibuat {new Date(complaint.createdAt ?? order.createdAt).toLocaleString("id-ID")}
                  </Text>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200/80 bg-white p-4">
              <Text className="mb-2 block text-sm font-semibold text-slate-800">Keterangan laporan</Text>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{complaint.description}</div>
              {complaint.resolutionNote ? (
                <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  <Text strong className="text-slate-800">Catatan admin: </Text>
                  {complaint.resolutionNote}
                </div>
              ) : null}
            </div>

            {complaint.evidence.length > 0 ? (
              <div className="mt-4">
                <Text className="mb-2 block text-sm font-semibold text-slate-800">
                  Bukti yang dikirim ({complaint.evidence.length})
                </Text>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {complaint.evidence.map((evidence, index) => (
                    <div
                      key={`${evidence.imageKey}-${index}`}
                      className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                    >
                      <ComplaintEvidenceImage
                        src={evidence.imageUrl}
                        alt={evidence.originalName ?? `Bukti ${index + 1}`}
                        height={88}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </DashboardSectionCard>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <DashboardSectionCard title="Item Pesanan" bodyPadding={0}>
            <div className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <div key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:p-5">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-xl text-slate-400 sm:h-[72px] sm:w-[72px]">
                      {itemImage(item) ? (
                        <img src={itemImage(item) ?? undefined} alt={itemName(item)} className="h-full w-full object-cover" />
                      ) : (
                        <ShoppingOutlined />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1 break-words">
                      <div className="flex flex-wrap items-center gap-2">
                        <Text strong>{itemName(item)}</Text>
                        {item.serviceId ? <Tag color="blue">JASA</Tag> : null}
                        {item.variantNameSnapshot ? <Text type="secondary">({item.variantNameSnapshot})</Text> : null}
                      </div>
                      <div className="flex flex-col gap-0.5 text-sm">
                        <Text type="secondary">
                          {item.qty} × {rp(item.priceSnapshot)}{!item.serviceId && item.unitSnapshot ? ` / ${item.unitSnapshot}` : ""}
                        </Text>
                        {item.serviceId && item.startsAt && item.endsAt ? (
                          <Text type="secondary">{formatWib(item.startsAt)} - {formatWib(item.endsAt)}</Text>
                        ) : null}
                        {item.serviceId ? (
                          <Text type="secondary">
                            {item.duration} {item.durationMode}
                            {item.unitCodeSnapshot ? ` • ${item.unitCodeSnapshot} - ${item.unitNameSnapshot}` : ""}
                          </Text>
                        ) : null}
                        {item.serviceSnapshot?.requirementsChecklist?.length ? (
                          <Text type="secondary">Syarat: {item.serviceSnapshot.requirementsChecklist.join(", ")}</Text>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <Text strong className="shrink-0">{rp(item.lineTotal)}</Text>
                </div>
              ))}
            </div>
          </DashboardSectionCard>

          {isService && serviceItem?.startsAt && serviceItem.endsAt ? (
            <DashboardSectionCard title="Jadwal Jasa" description="Detail jadwal dan unit yang dipesan.">
              <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                <DashboardInfoRow label="Jasa" value={serviceItem.serviceNameSnapshot} />
                <DashboardInfoRow label="Mulai" value={formatWib(serviceItem.startsAt)} />
                <DashboardInfoRow label="Selesai" value={formatWib(serviceItem.endsAt)} />
                <DashboardInfoRow label="Durasi" value={`${serviceItem.duration} ${serviceItem.durationMode}`} />
                <DashboardInfoRow label="Unit" value={`${serviceItem.unitCodeSnapshot ?? "-"} - ${serviceItem.unitNameSnapshot ?? "-"}`} />
                <DashboardInfoRow label="Tarif" value={`${rp(serviceItem.rateSnapshot ?? serviceItem.priceSnapshot)}/${serviceItem.durationMode}`} />
              </div>
            </DashboardSectionCard>
          ) : null}

          {isDpPaid ? (
            <Alert
              type="success"
              showIcon
              icon={<CheckCircleFilled />}
              message="DP diterima"
              description="Sisa tagihan dilunasi dan nota ditandatangani di kantor BUMDes. Bawa PDF bukti DP saat penandatanganan."
            />
          ) : null}

          <DashboardSectionCard title="Pembayaran & Dokumen">
            {order.paymentReviewFlag && !order.paymentReviewHandled ? (
              <Alert
                className="mb-4"
                type="warning"
                showIcon
                message="Pembayaran perlu peninjauan"
                description={order.paymentReviewNote || "Pembayaran terindikasi sukses di gateway namun status pesanan perlu ditinjau admin."}
              />
            ) : null}
            {canPay ? (
              <div className="mb-4">
                <Button danger loading={acting} onClick={handleCancel}>Batalkan Pesanan</Button>
              </div>
            ) : null}
            {documents.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {documents.map((document) => (
                  <div key={document.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Text strong>{document.fileName}</Text>
                      <Text type="secondary" className="block text-sm">
                        {document.kind} · {new Date(document.generatedAt).toLocaleString("id-ID")}
                      </Text>
                    </div>
                    <Button type="link" icon={<FilePdfOutlined />} onClick={() => handleDownload(document.id, document.fileName)}>
                      Unduh PDF
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                <FilePdfOutlined className="text-lg text-slate-400" />
                <Text type="secondary">Nota PDF akan tersedia setelah pembayaran sukses.</Text>
              </div>
            )}
          </DashboardSectionCard>

          {isService ? (
            <DashboardSectionCard title="Instruksi Serah Terima">
              <Alert
                type="info"
                showIcon
                icon={<EnvironmentOutlined />}
                message="Datang ke kantor BUMDes sesuai jadwal"
                description={
                  <div>
                    <Paragraph className="mb-1!"><strong>{order.pickupOfficeName || "Kantor BUMDes"}</strong></Paragraph>
                    <Paragraph className="mb-1!">{order.pickupOfficeAddress || "Alamat kantor BUMDes belum diatur."}</Paragraph>
                    <Paragraph className="mb-0!">Jam operasional: {order.pickupHours || "-"}</Paragraph>
                  </div>
                }
              />
            </DashboardSectionCard>
          ) : (
            <DashboardSectionCard
              title="Alamat Pengantaran"
              extra={canComplain ? <Button danger size="small" className="dashboard-complaint-shortcut" onClick={() => setComplaintOpen(true)}>Barang Tidak Diterima</Button> : null}
            >
              <Alert
                type="info"
                showIcon
                icon={<EnvironmentOutlined />}
                message={`${order.deliveryAddressSnapshot?.recipientName || order.buyerNameSnapshot || "Pembeli"} · ${order.deliveryAddressSnapshot?.phone || order.buyerPhoneSnapshot || "-"}`}
                description={
                  <div>
                    <Paragraph className="mb-1!">{addressText(order.deliveryAddressSnapshot)}</Paragraph>
                    {order.deliveredAt ? <Paragraph className="mb-1!">Diantar: {formatWib(order.deliveredAt)}</Paragraph> : null}
                    {order.autoCompleteAt && order.status === "DIANTAR" && !complaint ? (
                      <Paragraph className="mb-0!">Otomatis selesai: {formatWib(order.autoCompleteAt)}</Paragraph>
                    ) : null}
                  </div>
                }
              />
              {canComplain ? (
                <div className="mt-3 sm:hidden">
                  <Button danger block onClick={() => setComplaintOpen(true)}>Barang Tidak Diterima</Button>
                </div>
              ) : null}
              {hasOpenComplaint ? (
                <div className="mt-4 rounded-xl border border-[#E53935]/25 bg-[#E53935]/5 px-4 py-3 text-sm text-slate-700">
                  Selesaikan laporan terlebih dahulu sebelum menandai pesanan selesai.
                </div>
              ) : null}
            </DashboardSectionCard>
          )}

          {order.status === "MENUNGGU_PEMBAYARAN" || order.status === "MENUNGGU_PEMBAYARAN_DP" ? (
            <DashboardSectionCard title="Riwayat Progres Pesanan">
              <OrderTimeline events={order.events} />
            </DashboardSectionCard>
          ) : null}

          {order.settlement ? (
            <DashboardSectionCard title="Pelunasan Offline">
              <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                <DashboardInfoRow label="Nominal" value={rp(order.settlement.amount)} />
                <DashboardInfoRow label="Metode" value={order.settlement.method === "TUNAI" ? "Tunai" : "Transfer lain"} />
                <DashboardInfoRow label="Waktu serah terima" value={formatWib(order.settlement.handoverAt)} />
                <DashboardInfoRow label="Petugas" value={order.settlement.officerName || "-"} />
                {order.settlement.note ? <DashboardInfoRow label="Catatan" value={order.settlement.note} /> : null}
              </div>
              <Text type="secondary" className="mt-3 block text-xs">
                Pelunasan dicatat di kantor BUMDes tanpa PDF baru; tanda tangan fisik dilakukan pada PDF bukti DP.
              </Text>
            </DashboardSectionCard>
          ) : null}

          <OrderReviewPanel order={order} />
        </div>

        <div>
          <DashboardSectionCard title="Ringkasan Pesanan" className="dashboard-summary-panel">
            <DashboardInfoRow label="Invoice" value={order.invoiceNumber} />
            <DashboardInfoRow label="Jenis" value={isService ? "Jasa" : "Produk"} />
            <DashboardInfoRow label="Status" value={<Tag color={displayStatusColor}>{displayStatus}</Tag>} />
            <DashboardInfoRow label="Dibuat" value={new Date(order.createdAt).toLocaleString("id-ID")} />
            <DashboardInfoRow label="Batas bayar" value={order.expiresAt ? new Date(order.expiresAt).toLocaleString("id-ID") : "-"} />
            <DashboardInfoRow label="Dibayar" value={order.paidAt ? new Date(order.paidAt).toLocaleString("id-ID") : "-"} />
            <DashboardInfoRow label="Metode" value={order.paymentMethod || "-"} />
            <DashboardInfoRow label="Referensi" value={order.paymentReference || "-"} />
            <div className="dashboard-total-row">
              <Text strong>Total</Text>
              <strong>{rp(order.total)}</strong>
            </div>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><Text type="secondary">Sudah dibayar</Text><Text>{rp(order.paidAmount || 0)}</Text></div>
              {order.dpAmount > 0 ? <div className="flex justify-between"><Text type="secondary">DP</Text><Text>{rp(order.dpAmount)}</Text></div> : null}
              {order.remainingAmount > 0 ? (
                <div className="flex justify-between"><Text type="secondary">Sisa tagihan</Text><Text strong>{rp(order.remainingAmount)}</Text></div>
              ) : null}
            </div>
            {canPay ? (
              <Alert
                className="mt-4"
                type="warning"
                showIcon
                icon={<ClockCircleOutlined />}
                message={isDpPending ? "Menunggu pembayaran DP" : "Menunggu pembayaran"}
                description="Selesaikan pembayaran sebelum batas waktu 24 jam. Slot atau unit ditahan sampai pesanan dibatalkan, kedaluwarsa, atau dibayar."
              />
            ) : null}
            {isDpPaid ? (
              <Alert
                className="mt-4"
                type="success"
                showIcon
                icon={<SafetyCertificateOutlined />}
                message="DP sudah dibayar"
                description={`Sisa ${rp(order.remainingAmount)} dilunasi di kantor BUMDes dengan membawa PDF bukti DP.`}
              />
            ) : null}
            <div className="mt-5 flex flex-col gap-2">
              <Link to="/pesanan"><Button block>Semua Pesanan</Button></Link>
              <Link to="/katalog"><Button block>Belanja Lagi</Button></Link>
            </div>
          </DashboardSectionCard>
        </div>
      </div>

      <Modal
        open={complaintOpen}
        title="Laporan Barang Tidak Diterima"
        footer={null}
        onCancel={() => setComplaintOpen(false)}
        destroyOnClose
        centered
        width="min(640px, calc(100vw - 24px))"
        styles={{ body: { maxHeight: "min(72vh, 620px)", overflowY: "auto" } }}
      >
        <ComplaintForm
          orderId={order.id}
          onSuccess={() => {
            setComplaintOpen(false);
            void load(true, true);
          }}
        />
      </Modal>
    </div>
  );
}
