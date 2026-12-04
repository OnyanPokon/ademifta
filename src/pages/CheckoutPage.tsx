import { useEffect, useState } from "react";
import { Alert, Button, Empty, Select, Typography, App } from "antd";
import {
  CheckCircleFilled,
  ClockCircleOutlined,
  EnvironmentOutlined,
  FilePdfOutlined,
  QrcodeOutlined,
  SafetyCertificateOutlined,
  ShoppingCartOutlined,
} from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../contexts/CartContext";
import { checkoutProduct } from "../api/cartOrdersApi";
import { getAddresses } from "../api/addresses";
import type { Address } from "../api/addresses";
import type { DeliveryAddressSnapshot, Order } from "../api/cartOrders";
import { getErrorMessage } from "../api/client";
import { formatDateTime, formatRupiah } from "../utils/format";
import {
  DashboardHero,
  DashboardInfoRow,
  DashboardSectionCard,
} from "../components/dashboard/ui";

const { Text, Paragraph } = Typography;

function addressLabel(address: Address) {
  return `${address.label} - ${address.recipientName}`;
}

function addressDetail(address: Address | DeliveryAddressSnapshot | null | undefined) {
  if (!address) return "Alamat belum dipilih.";
  const parts = [
    address.addressLine,
    [address.rt && `RT ${address.rt}`, address.rw && `RW ${address.rw}`].filter(Boolean).join(" "),
    [address.kelurahan, address.kecamatan, address.kota, address.provinsi, address.postalCode]
      .filter(Boolean)
      .join(", "),
  ].filter(Boolean);
  return parts.join(", ") || "Alamat belum lengkap.";
}

export function CheckoutPage() {
  const { cart, refresh } = useCart();
  const { message } = App.useApp();
  const nav = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>();
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const items = cart?.items ?? [];
  const subtotal = items.reduce((total, item) => total + item.subtotal, 0);
  const hasIssues = items.some((item) => !item.available || item.qty > item.stock);

  useEffect(() => {
    getAddresses()
      .then((data) => {
        setAddresses(data);
        setSelectedAddressId(data.find((address) => address.isDefault)?.id ?? data[0]?.id);
      })
      .catch((error) => message.error(getErrorMessage(error, "Gagal memuat daftar alamat")))
      .finally(() => setLoadingAddresses(false));
  }, [message]);

  async function submit() {
    if (!selectedAddressId) {
      message.warning("Pilih alamat pengantaran terlebih dahulu");
      return;
    }
    setSubmitting(true);
    try {
      const order = await checkoutProduct(selectedAddressId);
      await refresh();
      setCreatedOrder(order);
      message.success("Pesanan berhasil dibuat. Silakan lakukan pembayaran.");
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal membuat pesanan"));
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  if (!cart || items.length === 0) {
    if (createdOrder) {
      return (
        <div className="space-y-5">
          <DashboardHero
            eyebrow="Pesanan Dibuat"
            title="Pesanan Anda Berhasil Dibuat"
            description={`Invoice ${createdOrder.invoiceNumber}. Selesaikan pembayaran sebelum ${formatDateTime(createdOrder.expiresAt)}.`}
            icon={<CheckCircleFilled />}
            tone="dark"
            meta={[<Text key="status">{createdOrder.statusLabel}</Text>, <Text key="total">{formatRupiah(createdOrder.total)}</Text>]}
          />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <DashboardSectionCard title="Ringkasan Pesanan" className="lg:col-span-2">
              <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                <DashboardInfoRow label="Invoice" value={createdOrder.invoiceNumber} />
                <DashboardInfoRow label="Status" value={createdOrder.statusLabel} />
                <DashboardInfoRow label="Total" value={formatRupiah(createdOrder.total)} />
                <DashboardInfoRow label="Batas bayar" value={formatDateTime(createdOrder.expiresAt)} />
                {createdOrder.dpAmount > 0 ? <DashboardInfoRow label="DP" value={formatRupiah(createdOrder.dpAmount)} /> : null}
                {createdOrder.remainingAmount > 0 ? <DashboardInfoRow label="Pelunasan" value={formatRupiah(createdOrder.remainingAmount)} /> : null}
              </div>
              <Alert
                className="mt-5"
                type="info"
                showIcon
                icon={<EnvironmentOutlined />}
                message="Alamat Pengantaran"
                description={addressDetail(createdOrder.deliveryAddressSnapshot)}
              />
            </DashboardSectionCard>
            <DashboardSectionCard title="Langkah Selanjutnya">
              <ol className="dashboard-step-list">
                <li className="dashboard-step-item">
                  <span className="dashboard-step-number">1</span>
                  <span className="dashboard-step-copy"><strong>Bayar pesanan</strong><span>Gunakan QRIS atau virtual account melalui Midtrans.</span></span>
                </li>
                <li className="dashboard-step-item">
                  <span className="dashboard-step-number">2</span>
                  <span className="dashboard-step-copy"><strong>Unduh nota PDF</strong><span>Dokumen tersedia setelah pembayaran sukses.</span></span>
                </li>
                <li className="dashboard-step-item">
                  <span className="dashboard-step-number">3</span>
                  <span className="dashboard-step-copy"><strong>Pantau pengiriman</strong><span>Admin akan menandai pesanan sedang diantar ke alamat Anda.</span></span>
                </li>
              </ol>
              <div className="mt-5 flex flex-col gap-2">
                <Button type="primary" size="large" block onClick={() => nav(`/pesanan/${createdOrder.id}`)}>Lihat Pesanan & Bayar</Button>
                <Button size="large" block onClick={() => nav("/katalog")}>Lanjut Belanja</Button>
              </div>
            </DashboardSectionCard>
          </div>
        </div>
      );
    }
    return (
      <DashboardSectionCard>
        <Empty description="Keranjang kosong" />
        <div className="mt-4 flex justify-center">
          <Link to="/katalog"><Button type="primary">Ke Katalog</Button></Link>
        </div>
      </DashboardSectionCard>
    );
  }

  const selectedAddress = addresses.find((address) => address.id === selectedAddressId);

  return (
    <div className="space-y-5">
      <DashboardHero
        eyebrow="Pembeli · Checkout"
        title="Konfirmasi Pesanan"
        description="Periksa item dan alamat pengantaran sebelum membuat pesanan. Pembayaran online via Midtrans."
        icon={<ShoppingCartOutlined />}
        meta={[<Text key="items">{items.length} item</Text>, <Text key="delivery">Diantar ke alamat</Text>]}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <DashboardSectionCard title="Item Pesanan" bodyPadding={0}>
            <div className="divide-y divide-slate-100">
              {items.map((item) => (
                <div key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:gap-4 sm:p-5">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-20 sm:w-20">
                    {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0 flex-1 break-words">
                    <div className="font-semibold text-slate-900">
                      {item.name}
                      {item.variantName ? <span className="ml-1 font-normal text-slate-500">({item.variantName})</span> : null}
                    </div>
                    <div className="mt-1 text-sm text-slate-500">
                      {item.qty} × {formatRupiah(item.price)}{item.unit ? ` / ${item.unit}` : ""}
                    </div>
                  </div>
                  <Text strong className="shrink-0 sm:mt-0">{formatRupiah(item.subtotal)}</Text>
                </div>
              ))}
            </div>
          </DashboardSectionCard>

          <DashboardSectionCard title="Alamat Pengantaran">
            {loadingAddresses ? (
              <Paragraph type="secondary">Memuat alamat...</Paragraph>
            ) : addresses.length === 0 ? (
              <Empty description="Belum ada alamat pengantaran" image={Empty.PRESENTED_IMAGE_SIMPLE}>
                <Link to="/akun/alamat"><Button type="primary">Tambah Alamat</Button></Link>
              </Empty>
            ) : (
              <>
                <Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Pilih alamat</Text>
                <Select
                  className="w-full"
                  loading={loadingAddresses}
                  value={selectedAddressId}
                  onChange={setSelectedAddressId}
                  options={addresses.map((address) => ({ value: address.id, label: addressLabel(address) }))}
                />
                {selectedAddress ? (
                  <Alert
                    className="mt-4"
                    type="info"
                    showIcon
                    icon={<EnvironmentOutlined />}
                    message={`${selectedAddress.recipientName} · ${selectedAddress.phone}`}
                    description={
                      <div>
                        <Paragraph className="mb-1!">{addressDetail(selectedAddress)}</Paragraph>
                        {selectedAddress.mapUrl ? <Paragraph className="mb-0!"><a href={selectedAddress.mapUrl} target="_blank" rel="noreferrer">Lihat titik di peta</a></Paragraph> : null}
                      </div>
                    }
                  />
                ) : null}
                <div className="mt-4">
                  <Link to="/akun/alamat"><Button size="small">Kelola Daftar Alamat</Button></Link>
                </div>
              </>
            )}
          </DashboardSectionCard>
        </div>

        <div className="lg:col-span-4">
          <DashboardSectionCard title="Ringkasan" className="dashboard-summary-panel">
            <DashboardInfoRow label="Subtotal" value={formatRupiah(subtotal)} />
            <DashboardInfoRow label="Ongkir" value="Rp 0" />
            <div className="dashboard-total-row">
              <Text strong>Total</Text>
              <strong>{formatRupiah(subtotal)}</strong>
            </div>
            {hasIssues ? (
              <Alert className="mt-4" type="warning" showIcon message="Ada item bermasalah" description="Kembali ke keranjang untuk memperbaiki stok atau ketersediaan." />
            ) : null}
            <div className="mt-5 flex flex-col gap-2">
              <Button type="primary" size="large" block loading={submitting} disabled={hasIssues || !selectedAddressId} onClick={submit}>
                Buat Pesanan & Lanjut Bayar
              </Button>
              <Button size="large" block onClick={() => nav("/keranjang")}>Kembali ke Keranjang</Button>
            </div>
            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <div className="flex items-center gap-2"><QrcodeOutlined className="text-blue-600" /> Bayar via QRIS atau virtual account.</div>
              <div className="flex items-center gap-2"><SafetyCertificateOutlined className="text-[var(--success)]" /> Pesanan ditahan selama 24 jam.</div>
              <div className="flex items-center gap-2"><ClockCircleOutlined className="text-amber-600" /> Status diperbarui setelah pembayaran.</div>
              <div className="flex items-center gap-2"><FilePdfOutlined className="text-blue-600" /> Nota PDF tersedia setelah lunas.</div>
            </div>
          </DashboardSectionCard>
        </div>
      </div>
    </div>
  );
}
