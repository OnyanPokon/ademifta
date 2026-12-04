import { useEffect, useState } from "react";
import { Button, Drawer, Pagination } from "antd";
import { CheckCircleFilled, ClockCircleOutlined, EnvironmentOutlined, FilterOutlined, ToolOutlined, WalletOutlined } from "@ant-design/icons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getCategories } from "../../api/catalogApi";
import { getServices } from "../../api/serviceApi";
import { catalogPathForTab } from "../../api/catalog";
import type { Category } from "../../api/catalog";
import type { Service, ServiceListResult } from "../../api/service";
import { getErrorMessage } from "../../api/client";
import { formatRupiah } from "../../utils/format";
import { MarketCard, type MarketBadge } from "../../components/catalog/MarketCard";
import { CatalogFilterPanel, CatalogHelpCard, CatalogHero, CatalogState, CatalogToolbar, CatalogStatStrip, useCatalogSearch } from "../../components/catalog/CatalogView";

const sortLabels: Record<string, string> = { terbaru: "Terbaru", terlaris: "Terlaris", harga_terendah: "Tarif Terendah", harga_tertinggi: "Tarif Tertinggi" };
function coverOf(s: Service) { return s.images.find((i) => i.isPrimary)?.imageUrl || s.images[0]?.imageUrl; }
function priceLabel(s: Service) { return s.effectivePriceMin !== s.effectivePriceMax ? `${formatRupiah(s.effectivePriceMin)} - ${formatRupiah(s.effectivePriceMax)}` : formatRupiah(s.effectivePriceMin); }
function suffix(s: Service) { return s.hourlyEnabled && s.dailyEnabled ? "per jam/hari" : s.hourlyEnabled ? "per jam" : "per hari"; }
function dpLabel(s?: Service | null) {
  if (!s?.dpEnabled || !s.dpType || !s.dpValue) return "";
  return s.dpType === "percent" ? `DP ${s.dpValue}%` : `DP ${formatRupiah(s.dpValue)}`;
}
function serviceBadges(s: Service): MarketBadge[] {
  const badges: MarketBadge[] = [];
  if (s.isFeatured) badges.push({ label: "UNGGULAN", tone: "gold" });
  if (dpLabel(s)) badges.push({ label: dpLabel(s), tone: "blue" });
  if (s.status !== "active") badges.push({ label: "NONAKTIF", tone: "muted" });
  else if (!s.available) badges.push({ label: "PENUH", tone: "red" });
  return badges;
}
function serviceStats(s: Service) {
  return [
    <span key="booked">{s.soldQty} booking</span>,
    <span key="unit">{s.unitCount} unit</span>,
    <span key="lead">{s.leadTimeHours ? `Lead ${s.leadTimeHours} jam` : "Siap dipesan"}</span>,
  ];
}

export function ServiceCatalogPage() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [cats, setCats] = useState<Category[]>([]);
  const [data, setData] = useState<ServiceListResult>({ items: [], total: 0, page: 1, pageSize: 9, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const q = sp.get("q") ?? ""; const categoryId = sp.get("categoryId") ?? ""; const sort = sp.get("sort") ?? "terbaru"; const featured = sp.get("featured") === "1"; const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
  const [search, setSearch] = useCatalogSearch(q, (v) => update({ q: v.trim() || undefined }));
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => { getCategories("SERVICE").then(setCats).catch(() => setCats([])); }, []);
  useEffect(() => {
    let on = true; setLoading(true); setError(null);
    getServices({ q: q || undefined, categoryId: categoryId || undefined, sort, featured: featured || undefined, page, pageSize: 9 })
      .then((r) => { if (on) setData(r); })
      .catch((e) => { if (on) setError(getErrorMessage(e, "Gagal memuat katalog jasa")); })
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
    <CatalogFilterPanel tab="jasa" categories={cats} categoryId={categoryId} sort={sort} featured={featured} hasActiveFilters={activeFilters.length > 0}
      lowPriceLabel="Tarif Terendah" highPriceLabel="Tarif Tertinggi"
      onTabChange={(v) => { if (v === "produk") nav(catalogPathForTab(v)); }}
      onCategoryChange={(v) => update({ categoryId: v })} onSortChange={(v) => update({ sort: v })} onFeaturedChange={(v) => update({ featured: v ? "1" : undefined })} onReset={reset} />
  );

  return (
    <div style={{ background: "#fff" }}>
      <CatalogHero
        eyebrow="Katalog Jasa - BUMDes"
        title="Jasa & Sewa Desa"
        description="Sewa peralatan, aula, atau layanan keterampilan desa. Tarif transparan, DP jelas, dan koordinasi penyerahan di kantor desa."
        highlights={["Tarif transparan", "Unit real-time", "Slot ditahan 24 jam"]}
      />
      <div className="app-container catalog-layout">
        <div className="catalog-sidebar hidden md:block">{filterPanel}</div>
        <div className="min-w-0">
          <div className="mb-4 md:hidden">
            <Button block icon={<FilterOutlined />} onClick={() => setFilterOpen(true)}>Filter &amp; Urutkan</Button>
          </div>
          <CatalogToolbar search={search} placeholder="Cari jasa, deskripsi, atau kategori..." total={data.total} noun="jasa" activeFilters={activeFilters}
            onSearchChange={setSearch} onSearch={(v) => update({ q: v.trim() || undefined })} onReset={reset} />
          <CatalogStatStrip items={[{ icon: <CheckCircleFilled />, label: "Tarif", value: "Transparan" }, { icon: <WalletOutlined />, label: "Pembayaran", value: dpLabel(data.items[0]) || "DP jelas" }, { icon: <EnvironmentOutlined />, label: "Lokasi", value: "Kantor desa" }]} />
          <CatalogState loading={loading} error={error} isEmpty={data.items.length === 0} emptyText="Belum ada jasa yang cocok." onReset={reset}>
            <div className="product-grid">
              {data.items.map((s) => (
                <MarketCard key={s.id} variant="service" title={s.name} eyebrow={s.categoryName} price={priceLabel(s)} pricePrefix={s.effectivePriceMin !== s.effectivePriceMax ? "Mulai dari" : undefined} priceSuffix={suffix(s)}
                  imageUrl={coverOf(s)} fallbackIcon={<ToolOutlined />}
                  badges={serviceBadges(s)}
                  rating={{ average: s.ratingAverage, count: s.ratingCount }}
                  stats={serviceStats(s)}
                  ctaLabel="Pilih Jadwal"
                  unavailable={!s.available}
                  onClick={() => nav(`/jasa/${s.id}`)}
                />
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 32 }}>
              <Pagination current={data.page} total={data.total} pageSize={data.pageSize} onChange={(v) => update({ page: String(v) })} showSizeChanger={false} />
            </div>
          </CatalogState>
          <CatalogHelpCard title="Butuh bantuan memilih jasa?" description="Tim BUMDes siap membantu menjelaskan tarif, durasi, dan kebutuhan sebelum Anda memesan." actions={<Button icon={<ClockCircleOutlined />} onClick={() => nav("/")}>Jam Layanan</Button>} />
        </div>
      </div>
      <Drawer title="Filter & Urutkan" placement="right" width={320} open={filterOpen} onClose={() => setFilterOpen(false)} className="catalog-filter-drawer">
        {filterPanel}
      </Drawer>
    </div>
  );
}
