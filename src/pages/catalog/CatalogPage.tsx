import { useEffect, useState } from "react";
import { Button, Drawer, Pagination } from "antd";
import { ArrowRightOutlined, CheckCircleFilled, EnvironmentOutlined, FilterOutlined, SafetyCertificateOutlined, ShopOutlined } from "@ant-design/icons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getCategories, getProducts } from "../../api/catalogApi";
import { catalogPathForTab } from "../../api/catalog";
import type { Category, Product } from "../../api/catalog";
import { getErrorMessage } from "../../api/client";
import { formatRupiah } from "../../utils/format";
import { MarketCard, type MarketBadge } from "../../components/catalog/MarketCard";
import { CatalogFilterPanel, CatalogHelpCard, CatalogHero, CatalogState, CatalogToolbar, CatalogStatStrip, useCatalogSearch } from "../../components/catalog/CatalogView";

const sortLabels: Record<string, string> = { terbaru: "Terbaru", terlaris: "Terlaris", harga_terendah: "Harga Terendah", harga_tertinggi: "Harga Tertinggi" };
function coverOf(p: Product) { return p.images.find((i) => i.isPrimary)?.imageUrl || p.images[0]?.imageUrl; }
function priceLabel(p: Product) { return p.hasVariants && p.effectivePriceMin !== p.effectivePriceMax ? `${formatRupiah(p.effectivePriceMin)} - ${formatRupiah(p.effectivePriceMax)}` : formatRupiah(p.effectivePriceMin || p.basePrice); }
function productBadges(p: Product): MarketBadge[] {
  const badges: MarketBadge[] = [];
  if (p.isFeatured) badges.push({ label: "UNGGULAN", tone: "gold" });
  if (p.hasVariants) badges.push({ label: "ADA VARIAN", tone: "blue" });
  if (p.status !== "active") badges.push({ label: "NONAKTIF", tone: "muted" });
  else if (!p.available) badges.push({ label: "HABIS", tone: "red" });
  return badges;
}
function productStats(p: Product) {
  return [
    <span key="stock">Stok <b className={p.available ? "stock-live" : "stock-empty"}>{p.totalStock}</b></span>,
    <span key="sold">{p.soldQty} terjual</span>,
  ];
}

export function CatalogPage() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [cats, setCats] = useState<Category[]>([]);
  const [data, setData] = useState({ items: [] as Product[], total: 0, page: 1, pageSize: 12, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const q = sp.get("q") ?? ""; const categoryId = sp.get("categoryId") ?? ""; const sort = sp.get("sort") ?? "terbaru"; const featured = sp.get("featured") === "1"; const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
  const [search, setSearch] = useCatalogSearch(q, (v) => update({ q: v.trim() || undefined }));
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => { getCategories("PRODUCT").then(setCats).catch(() => setCats([])); }, []);
  useEffect(() => {
    let on = true; setLoading(true); setError(null);
    getProducts({ q: q || undefined, categoryId: categoryId || undefined, sort, featured: featured || undefined, page, pageSize: 12 })
      .then((r) => { if (on) setData({ items: r.items, total: r.total, page: r.page, pageSize: r.pageSize, totalPages: r.totalPages }); })
      .catch((e) => { if (on) setError(getErrorMessage(e, "Gagal memuat katalog produk")); })
      .finally(() => { if (on) setLoading(false); });
    return () => { on = false; };
  }, [q, categoryId, sort, featured, page]);

  function update(params: Record<string, string | boolean | undefined>) {
    const next = new URLSearchParams(sp);
    Object.entries(params).forEach(([k, v]) => { if (!v) next.delete(k); else next.set(k, String(v)); });
    if (!("page" in params)) next.delete("page");
    setSp(next);
  }
  function reset() { setSearch(""); setSp(new URLSearchParams()); }
  const activeFilters = [
    ...(q ? [{ label: `Pencarian: ${q}`, onRemove: () => update({ q: undefined }) }] : []),
    ...(categoryId ? [{ label: `Kategori: ${cats.find((c) => c.id === categoryId)?.name ?? "Terpilih"}`, onRemove: () => update({ categoryId: undefined }) }] : []),
    ...(featured ? [{ label: "Unggulan saja", onRemove: () => update({ featured: undefined }) }] : []),
    ...(sort !== "terbaru" ? [{ label: `Urutan: ${sortLabels[sort] ?? sort}`, onRemove: () => update({ sort: undefined }) }] : []),
  ];
  const filterPanel = (
    <CatalogFilterPanel tab="produk" categories={cats} categoryId={categoryId} sort={sort} featured={featured} hasActiveFilters={activeFilters.length > 0}
      lowPriceLabel="Harga Terendah" highPriceLabel="Harga Tertinggi"
      onTabChange={(v) => { if (v === "jasa") nav(catalogPathForTab(v)); }}
      onCategoryChange={(v) => update({ categoryId: v })} onSortChange={(v) => update({ sort: v })} onFeaturedChange={(v) => update({ featured: v ? "1" : undefined })} onReset={reset} />
  );

  return (
    <div style={{ background: "#fff" }}>
      <CatalogHero
        eyebrow="Katalog Produk - BUMDes"
        title="Produk Desa Pilihan"
        description="Temukan hasil tani, kerajinan, dan produk lokal BUMDes. Bandingkan harga, cek ketersediaan, lalu ambil di kantor desa."
        highlights={["Resmi BUMDes", "Pembayaran aman", "Tanpa ongkir"]}
      />
      <div className="app-container catalog-layout">
        <div className="catalog-sidebar hidden md:block">{filterPanel}</div>
        <div className="min-w-0">
          <div className="mb-4 md:hidden">
            <Button block icon={<FilterOutlined />} onClick={() => setFilterOpen(true)}>Filter &amp; Urutkan</Button>
          </div>
          <CatalogToolbar search={search} placeholder="Cari produk, deskripsi, atau kategori..." total={data.total} noun="produk" activeFilters={activeFilters}
            onSearchChange={setSearch} onSearch={(v) => update({ q: v.trim() || undefined })} onReset={reset} />
          <CatalogStatStrip items={[{ icon: <CheckCircleFilled />, label: "Resmi BUMDes", value: "Terverifikasi" }, { icon: <SafetyCertificateOutlined />, label: "Pembayaran", value: "Aman" }, { icon: <EnvironmentOutlined />, label: "Pengiriman", value: "Ke alamat" }]} />
          <CatalogState loading={loading} error={error} isEmpty={data.items.length === 0} emptyText="Belum ada produk yang cocok." onReset={reset} skeletonCount={9}>
            <div className="product-grid">
              {data.items.map((p) => (
                <MarketCard key={p.id} title={p.name} eyebrow={p.categoryName} price={priceLabel(p)} pricePrefix={p.hasVariants && p.effectivePriceMin !== p.effectivePriceMax ? "Mulai dari" : undefined} priceSuffix={`/${p.unit}`}
                  imageUrl={coverOf(p)} fallbackIcon={<ShopOutlined />}
                  badges={productBadges(p)}
                  rating={{ average: p.ratingAverage, count: p.ratingCount }}
                  stats={productStats(p)}
                  ctaLabel="Lihat Detail"
                  unavailable={!p.available}
                  onClick={() => nav(`/produk/${p.id}`)}
                />
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 32 }}>
              <Pagination current={data.page} total={data.total} pageSize={data.pageSize} onChange={(v) => update({ page: String(v) })} showSizeChanger={false} />
            </div>
          </CatalogState>
          <CatalogHelpCard title="Butuh bantuan memilih produk?" description="Tim BUMDes siap membantu informasi ketersediaan, pembayaran, dan pengiriman produk."
 actions={<Button icon={<ArrowRightOutlined />} onClick={() => nav("/")}>Info Layanan</Button>} />
        </div>
      </div>
      <Drawer title="Filter & Urutkan" placement="right" width={320} open={filterOpen} onClose={() => setFilterOpen(false)} className="catalog-filter-drawer">
        {filterPanel}
      </Drawer>
    </div>
  );
}
