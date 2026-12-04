import { useEffect, useMemo, useState } from "react";
import { Alert, App, Button, Empty, InputNumber, Modal, Tag, Typography } from "antd";
import {
  ArrowRightOutlined,
  DeleteOutlined,
  EnvironmentOutlined,
  FilePdfOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
} from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { clearGuestCart, readGuestCart, writeGuestCart } from "../utils/guestCart";
import { DashboardHero } from "../components/dashboard/ui";

const { Text, Title } = Typography;
const rp = (value: number) => `Rp ${Number(value).toLocaleString("id-ID")}`;

export function CartPage() {
  const { user } = useAuth();
  const { cart, loading, updateQty, removeItem, clear } = useCart();
  const { message } = App.useApp();
  const nav = useNavigate();
  const [guestItems, setGuestItems] = useState<any[]>([]);
  const [guestLoading, setGuestLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadGuest() {
      if (user?.role === "pembeli") return;
      const raw = readGuestCart();
      if (raw.length === 0) {
        if (mounted) setGuestItems([]);
        return;
      }
      setGuestLoading(true);
      try {
        const rows = await Promise.all(raw.map(async (item) => {
          const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || "/api"}/products/${item.productId}`, {
            headers: { "ngrok-skip-browser-warning": "1" },
          });
          if (!response.ok) return null;
          const json = await response.json();
          const product = json.product;
          const variant = product.hasVariants ? product.variants.find((entry: any) => entry.id === item.variantId) : null;
          const price = variant ? variant.price : product.basePrice;
          const stock = variant ? variant.stock : product.totalStock;
          const imageUrl = product.images?.find((entry: any) => entry.isPrimary)?.imageUrl || product.images?.[0]?.imageUrl || null;
          return {
            key: `${item.productId}:${item.variantId ?? ""}`,
            productId: item.productId,
            variantId: item.variantId ?? null,
            qty: item.qty,
            name: product.name,
            variantName: variant?.name ?? null,
            unit: product.unit || "",
            price,
            stock,
            available: product.status === "active" && stock > 0,
            imageUrl,
            subtotal: price * item.qty,
          };
        }));
        if (mounted) setGuestItems(rows.filter(Boolean));
      } finally {
        if (mounted) setGuestLoading(false);
      }
    }
    loadGuest();
    return () => { mounted = false; };
  }, [user]);

  const items = user?.role === "pembeli" ? (cart?.items ?? []) : guestItems;
  const isLoading = user?.role === "pembeli" ? loading : guestLoading;
  const subtotal = useMemo(() => items.reduce((total: number, item: any) => total + (item.subtotal ?? item.price * item.qty), 0), [items]);
  const hasIssues = items.some((item: any) => !item.available || item.qty > item.stock);

  function updateGuest(key: string, qty: number) {
    const raw = readGuestCart();
    const guest = guestItems.find((item: any) => item.key === key);
    if (!guest) return;
    const next = raw.map((entry) => (
      entry.productId === guest.productId && (entry.variantId ?? null) === (guest.variantId ?? null)
        ? { ...entry, qty }
        : entry
    ));
    writeGuestCart(next);
    setGuestItems((previous) => previous.map((item: any) => (
      item.key === key ? { ...item, qty, subtotal: item.price * qty } : item
    )));
  }

  function removeGuest(key: string) {
    const guest = guestItems.find((item: any) => item.key === key);
    if (!guest) return;
    const next = readGuestCart().filter((entry) => !(
      entry.productId === guest.productId && (entry.variantId ?? null) === (guest.variantId ?? null)
    ));
    writeGuestCart(next);
    setGuestItems((previous) => previous.filter((item: any) => item.key !== key));
  }

  function clearItems() {
    if (user?.role === "pembeli") {
      Modal.confirm({ title: "Kosongkan keranjang?", onOk: clear });
      return;
    }
    clearGuestCart();
    setGuestItems([]);
  }

  return (
    <div className="app-container section-gap">
      <DashboardHero
        eyebrow="Keranjang Pembelian"
        title="Keranjang Anda"
        description="Periksa item sebelum checkout. Bayar online, lalu pantau pengiriman ke alamat Anda."
        icon={<ShoppingCartOutlined />}
        meta={[
          <Text key="items">{items.length} item</Text>,
          <Text key="delivery">Diantar ke alamat</Text>,
        ]}
        actions={[
          <Link key="catalog" to="/katalog"><Button type="primary">Tambah Produk</Button></Link>,
          <Link key="services" to="/jasa"><Button>Lihat Jasa</Button></Link>,
        ]}
      />

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="surface-card lg:col-span-8">
          <div className="border-b border-slate-100 px-5 py-4">
            <Title level={4} className="mb-0!">Item Keranjang</Title>
          </div>
          {isLoading ? (
            <div className="p-6 text-sm text-slate-500">Memuat keranjang...</div>
          ) : items.length === 0 ? (
            <div className="dashboard-empty-panel">
              <ShoppingOutlined className="text-4xl text-slate-300" />
              <h3>Keranjang Anda kosong</h3>
              <p>Tambahkan produk dari katalog BUMDes untuk memulai pesanan.</p>
              <Link to="/katalog"><Button type="primary" icon={<ShoppingOutlined />}>Mulai Belanja</Button></Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((item: any) => {
                const key = item.id ?? item.key;
                const overStock = item.qty > item.stock;
                return (
                  <div key={key} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Text strong className="text-base">{item.name}</Text>
                        {item.variantName ? <Tag color="blue">{item.variantName}</Tag> : null}
                        {!item.available ? <Tag color="red">Tidak tersedia</Tag> : null}
                        {overStock ? <Tag color="warning">Melebihi stok</Tag> : null}
                      </div>
                      <div className="mt-1 text-sm text-slate-500">
                        {rp(item.price)}{item.unit ? ` / ${item.unit}` : ""} · Stok {item.stock}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <Text type="secondary">Jumlah</Text>
                        <InputNumber
                          min={1}
                          max={Math.max(1, item.stock)}
                          value={item.qty}
                          onChange={(value) => {
                            if (!value) return;
                            if (user?.role === "pembeli") void updateQty(item.id, Number(value));
                            else updateGuest(String(key), Number(value));
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-start justify-between gap-4 sm:flex-col sm:items-end">
                      <Text strong className="text-blue-600">{rp(item.subtotal ?? item.price * item.qty)}</Text>
                      <Button
                        danger
                        type="text"
                        icon={<DeleteOutlined />}
                        onClick={() => (user?.role === "pembeli" ? removeItem(item.id) : removeGuest(String(key)))}
                      >
                        Hapus
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {items.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
              <Button onClick={clearItems}>Kosongkan Keranjang</Button>
              <Link to="/katalog"><Button type="primary" icon={<ArrowRightOutlined />}>Tambah Produk Lain</Button></Link>
            </div>
          ) : null}
        </section>

        <aside className="surface-card h-fit lg:sticky lg:top-24 lg:col-span-4">
          <div className="border-b border-slate-100 px-5 py-4">
            <Title level={4} className="mb-0!">Ringkasan Belanja</Title>
          </div>
          <div className="space-y-4 p-5">
            <div className="flex justify-between text-sm">
              <Text type="secondary">Total item</Text>
              <Text>{items.reduce((total: number, item: any) => total + item.qty, 0)}</Text>
            </div>
            <div className="flex justify-between text-sm">
              <Text type="secondary">Subtotal</Text>
              <Text strong>{rp(subtotal)}</Text>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-baseline justify-between">
                <Text strong>Total</Text>
                <Title level={3} className="mb-0!">{rp(subtotal)}</Title>
              </div>
            </div>
            <Alert
              type="info"
              showIcon
              icon={<EnvironmentOutlined />}
              message="Pengiriman ke alamat pembeli"
              description="Produk diantar ke alamat yang Anda simpan. Nota PDF tersedia setelah pembayaran sukses."
            />
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FilePdfOutlined className="text-blue-600" />
              Nota PDF tersedia setelah pembayaran sukses.
            </div>
            {hasIssues ? <Alert type="warning" showIcon message="Ada item yang perlu diperbaiki" description="Periksa ketersediaan dan stok sebelum checkout." /> : null}
            <Button
              type="primary"
              size="large"
              block
              disabled={items.length === 0 || hasIssues}
              onClick={() => {
                if (!user) {
                  nav(`/masuk?redirect=${encodeURIComponent("/checkout")}`);
                  return;
                }
                if (user.role !== "pembeli") {
                  message.info("Checkout hanya untuk akun pembeli.");
                  return;
                }
                nav("/checkout");
              }}
            >
              Lanjut ke Checkout
            </Button>
            {!user ? <Text type="secondary" className="block text-xs">Anda perlu masuk atau daftar untuk checkout. Keranjang tamu akan digabung setelah login.</Text> : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
