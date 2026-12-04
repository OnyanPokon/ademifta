import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Alert, App, Breadcrumb, Button, Card, Divider, Image, Rate, Skeleton, Tag, Typography } from "antd";
import { ArrowLeftOutlined, EnvironmentOutlined, SafetyCertificateOutlined, ShopOutlined, ShoppingCartOutlined } from "@ant-design/icons";
import { getProduct } from "../../api/catalogApi";
import type { Product } from "../../api/catalog";
import { getErrorMessage } from "../../api/client";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";
import { addGuestCartItem } from "../../utils/guestCart";
import { ReviewSection } from "../../components/reviews/ReviewSection";

const { Title, Paragraph, Text } = Typography;
function formatRupiah(n: number) { return `Rp ${n.toLocaleString("id-ID")}`; }

export function ProductDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { message, modal } = App.useApp();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getProduct(id)
      .then((p) => {
        setProduct(p);
        if (p.variants[0]) setSelectedVariant(p.variants[0].id);
        const primary = p.images.find((i) => i.isPrimary)?.imageUrl || p.images[0]?.imageUrl || null;
        setActiveImage(primary);
      })
      .catch((e) => setError(getErrorMessage(e, "Produk tidak ditemukan")))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="bg-slate-50/50 pb-16"><div className="app-container py-8"><div className="grid gap-6 lg:grid-cols-12"><div className="lg:col-span-7"><Skeleton.Image active className="!h-[420px] !w-full" /><Skeleton active paragraph={{ rows: 4 }} className="mt-6" /></div><div className="lg:col-span-5"><Skeleton active paragraph={{ rows: 10 }} /></div></div></div></div>
  );
  if (error || !product) return <div className="app-container py-8"><Alert type="error" showIcon message={error || "Produk tidak ditemukan"} action={<Button onClick={() => nav("/katalog")}>Kembali</Button>} /></div>;

  const activeVariant = product.hasVariants ? product.variants.find((v) => v.id === selectedVariant) ?? null : null;
  const displayPrice = activeVariant ? activeVariant.price : (product.hasVariants ? product.effectivePriceMin : product.basePrice);
  const displayStock = activeVariant ? activeVariant.stock : product.totalStock;
  const available = product.status === "active" && displayStock > 0;
  const images = product.images;
  const mainImage = activeImage || images.find((i) => i.isPrimary)?.imageUrl || images[0]?.imageUrl || null;

  async function onAddToCart() {
    if (!product) return;
    if (product.hasVariants && !selectedVariant) { message.warning("Pilih varian terlebih dahulu"); return; }
    if (!available) return;
    const payload = { productId: product.id, variantId: product.hasVariants ? selectedVariant : null, qty: 1 };
    if (!user) {
      addGuestCartItem(payload);
      message.success("Produk ditambahkan ke keranjang. Masuk untuk checkout.");
      nav(`/masuk?redirect=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    if (user.role !== "pembeli") { message.info("Keranjang checkout hanya tersedia untuk akun pembeli."); return; }
    setAdding(true);
    try {
      await addItem(payload);
      message.success("Produk ditambahkan ke keranjang");
    } catch (e: any) {
      if (e?.response?.status === 409 && e?.response?.data?.code === "CART_KIND_CONFLICT") {
        modal.confirm({
          title: "Ganti keranjang aktif?",
          content: "Keranjang Anda saat ini berisi jenis pesanan berbeda. Keranjang lama akan dikosongkan dan diganti dengan produk ini.",
          okText: "Ganti Keranjang",
          cancelText: "Batal",
          onOk: async () => { await addItem({ ...payload, replaceCart: true }); message.success("Keranjang diganti dan produk ditambahkan"); },
        });
      } else {
        message.error(getErrorMessage(e, "Gagal menambah ke keranjang"));
      }
    } finally { setAdding(false); }
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      <div className="app-container py-6 sm:py-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Breadcrumb
            className="text-sm"
            items={[
              { title: <a onClick={() => nav("/")} className="text-slate-500 hover:!text-[var(--ant-color-primary)]">Beranda</a> },
              { title: <a onClick={() => nav("/katalog")} className="text-slate-500 hover:!text-[var(--ant-color-primary)]">Katalog</a> },
              { title: <span className="text-slate-800">{product.name}</span> },
            ]}
          />
          <Button icon={<ArrowLeftOutlined />} onClick={() => nav("/katalog")} className="w-fit">Kembali ke katalog</Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <Card className="!rounded-xl !border-slate-200/80 shadow-sm" styles={{ body: { padding: 20 } }}>
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                {mainImage ? (
                  <Image.PreviewGroup items={images.map((i) => i.imageUrl)}>
                    <Image src={mainImage} alt={product.name} width="100%" style={{ width: "100%", height: "auto", aspectRatio: "4 / 3", objectFit: "contain", background: "#ffffff", display: "block" }} />
                  </Image.PreviewGroup>
                ) : (
                  <div className="flex h-[260px] flex-col items-center justify-center gap-3 bg-slate-50 text-slate-300 sm:h-[420px]">
                    <ShopOutlined style={{ fontSize: 64 }} />
                    <span className="text-sm text-slate-400">Gambar produk belum tersedia</span>
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                  {images.map((img) => {
                    const active = mainImage === img.imageUrl;
                    return (
                      <Button
                        key={img.id}
                        type="default"
                        onClick={() => setActiveImage(img.imageUrl)}
                        className={`!h-16 !w-16 !min-w-16 !overflow-hidden !rounded-lg !p-0 sm:!h-20 sm:!w-20 sm:!min-w-20 ${active ? "!border-[var(--ant-color-primary)] !shadow-[0_0_0_1px_var(--ant-color-primary)]" : "!border-slate-200 hover:!border-slate-300"}`}
                        aria-label={`Pilih gambar ${product.name}`}
                      >
                        <img src={img.imageUrl} alt={product.name} className="h-full w-full object-cover" loading="lazy" onError={(e) => { e.currentTarget.style.opacity = "0.35"; }} />
                      </Button>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="!mt-6 !rounded-xl !border-slate-200/80 shadow-sm" styles={{ header: { padding: "18px 24px", minHeight: "auto" }, body: { padding: 24 } }} title={<span className="text-[15px] font-semibold text-slate-900">Deskripsi Produk</span>}>
              {product.description ? <Paragraph className="!mb-0 whitespace-pre-wrap text-[15px] leading-7 text-slate-600">{product.description}</Paragraph> : <div className="rounded-lg bg-slate-50 px-4 py-5 text-sm text-slate-500">Belum ada deskripsi untuk produk ini.</div>}
            </Card>

            <Card className="!mt-6 !rounded-xl !border-slate-200/80 shadow-sm" styles={{ header: { padding: "18px 24px", minHeight: "auto" }, body: { padding: 24 } }} title={<span className="text-[15px] font-semibold text-slate-900">Ulasan Pembeli</span>}>
              <ReviewSection targetKind="PRODUCT" targetId={product.id} />
            </Card>
          </div>

          <div className="lg:col-span-5">
            <div className="dashboard-summary-panel public-summary-panel space-y-5">
              <Card className="!rounded-xl !border-slate-200/80 shadow-sm" styles={{ body: { padding: 24 } }}>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag className="detail-tag detail-tag--neutral">{product.categoryName}</Tag>
                  {product.isFeatured ? <Tag className="detail-tag detail-tag--gold">Unggulan</Tag> : null}
                  <Tag className={`detail-tag ${available ? "detail-tag--success" : "detail-tag--danger"}`}>{available ? "Tersedia" : "Stok Habis"}</Tag>
                </div>

                <h1 className="mt-6 mb-3 text-[24px] font-bold leading-[1.25] tracking-tight text-slate-900 sm:text-[30px]">{product.name}</h1>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Rate disabled allowHalf value={product.ratingAverage ?? 0} className="!text-base" />
                  <span className="font-medium text-slate-700">{product.ratingAverage ? Number(product.ratingAverage).toFixed(1) : "0.0"}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500">{product.ratingCount > 0 ? `${product.ratingCount} ulasan` : "Belum ada ulasan"}</span>
                </div>

                <Divider className="!my-5" />

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-4">
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Harga</div>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="text-[26px] font-bold leading-none tracking-tight text-slate-900 sm:text-[32px]">
                      {product.hasVariants && !activeVariant ? `${formatRupiah(product.effectivePriceMin)} - ${formatRupiah(product.effectivePriceMax)}` : formatRupiah(displayPrice)}
                    </span>
                    {product.unit ? <span className="text-sm font-medium text-slate-500">/ {product.unit}</span> : null}
                  </div>
                </div>

                {product.hasVariants && (
                  <div className="mt-6">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900">Pilih varian</span>
                      {activeVariant ? <span className="text-xs text-slate-500">Dipilih: {activeVariant.name}</span> : <span className="text-xs text-amber-600">Wajib pilih</span>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {product.variants.map((v) => (
                        <Button key={v.id} type={selectedVariant === v.id ? "primary" : "default"} onClick={() => setSelectedVariant(v.id)} disabled={v.stock <= 0} className="!h-9 !rounded-md !px-4">
                          {v.name}{v.stock <= 0 ? " (Habis)" : ""}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  {[
                    { label: "Kategori", value: product.categoryName || "-" },
                    { label: "Satuan", value: product.unit || "-" },
                    { label: "Stok", value: displayStock > 0 ? `${displayStock} tersedia` : "Habis" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg border border-slate-200 bg-white p-3.5">
                      <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{item.label}</div>
                      <div className="mt-1.5 text-sm font-semibold text-slate-900">{item.value}</div>
                    </div>
                  ))}
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Status</div>
                    <div className="mt-1.5"><Tag className={`detail-tag ${available ? "detail-tag--success" : "detail-tag--danger"}`}>{available ? "Siap dipesan" : "Tidak tersedia"}</Tag></div>
                  </div>
                </div>

                <div className="mt-6">
                  <Button type="primary" size="large" block icon={<ShoppingCartOutlined />} loading={adding} disabled={!available} onClick={onAddToCart} className="!h-12 !rounded-lg !text-[15px] !font-semibold">
                    {available ? "Tambah ke Keranjang" : "Stok Habis"}
                  </Button>
                  <p className="mt-5 mb-0 text-center text-xs leading-relaxed text-slate-500">
                    {available ? "Checkout tersedia untuk akun pembeli. Pesanan diantar ke alamat yang Anda simpan." : "Produk atau varian ini sedang tidak tersedia. Silakan cek kembali nanti."}
                  </p>
                </div>
              </Card>

              <Card className="!rounded-xl !border-slate-200/80 shadow-sm" styles={{ body: { padding: 20 } }}>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[var(--ant-color-primary)]"><EnvironmentOutlined /></span>
                    <div><div className="text-sm font-semibold text-slate-900">Pengiriman ke alamat</div><div className="mt-0.5 text-sm leading-relaxed text-slate-500">Pesanan diantar ke alamat yang Anda simpan saat checkout.</div></div>
                  </div>
                  <div className="h-px bg-slate-100" />
                  <div className="flex gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[var(--ant-color-primary)]"><SafetyCertificateOutlined /></span>
                    <div><div className="text-sm font-semibold text-slate-900">Pembayaran aman</div><div className="mt-0.5 text-sm leading-relaxed text-slate-500">Diproses melalui Midtrans. Nota PDF tersedia setelah pembayaran sukses.</div></div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
