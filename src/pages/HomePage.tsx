import { useEffect, useState } from "react";
import { Alert, Button, Empty, Skeleton } from "antd";
import { ArrowRightOutlined, ClockCircleOutlined, SafetyCertificateOutlined, ShopOutlined, CheckCircleFilled, EnvironmentOutlined, ToolOutlined } from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { getActiveBanners, getLandingContent } from "../api/siteApi";
import { getCategories, getProducts } from "../api/catalogApi";
import { getServices } from "../api/serviceApi";
import type { Banner, BumdesProfile, KeunggulanItem } from "../api/site";
import { catalogPathForTab, isCategoryVisibleIn } from "../api/catalog";
import type { Category, Product } from "../api/catalog";
import type { Service } from "../api/service";
import { getErrorMessage } from "../api/client";
import { formatRupiah } from "../utils/format";
import { MarketCard, type MarketBadge } from "../components/catalog/MarketCard";

type Tab = "produk" | "jasa";
function pCover(p?: Product) { return p?.images.find((i) => i.isPrimary)?.imageUrl || p?.images[0]?.imageUrl; }
function sCover(s?: Service) { return s?.images.find((i) => i.isPrimary)?.imageUrl || s?.images[0]?.imageUrl; }
function price(p: Product) { return p.hasVariants && p.effectivePriceMin !== p.effectivePriceMax ? `${formatRupiah(p.effectivePriceMin)} - ${formatRupiah(p.effectivePriceMax)}` : formatRupiah(p.effectivePriceMin || p.basePrice); }
function serviceSuffix(s: Service) { return s.hourlyEnabled && s.dailyEnabled ? "per jam/hari" : s.hourlyEnabled ? "per jam" : "per hari"; }
function dpLabel(s: Service) { return !s.dpEnabled || !s.dpType || !s.dpValue ? "" : s.dpType === "percent" ? `DP ${s.dpValue}%` : `DP ${formatRupiah(s.dpValue)}`; }
function productBadges(p: Product, rank: number): MarketBadge[] {
  const badges: MarketBadge[] = [];
  if (rank === 0) badges.push({ label: "TERLARIS", tone: "red" });
  else if (p.isFeatured) badges.push({ label: "UNGGULAN", tone: "gold" });
  else if (p.hasVariants) badges.push({ label: "ADA VARIAN", tone: "blue" });
  if (!p.available) badges.push({ label: "HABIS", tone: "muted" });
  return badges;
}
function productStats(p: Product) {
  return [
    <span key="stock">Stok <b className={p.available ? "stock-live" : "stock-empty"}>{p.totalStock}</b></span>,
    <span key="sold">{p.soldQty} terjual</span>,
  ];
}
function serviceBadges(s: Service): MarketBadge[] {
  const badges: MarketBadge[] = [];
  if (s.isFeatured) badges.push({ label: "UNGGULAN", tone: "gold" });
  if (dpLabel(s)) badges.push({ label: dpLabel(s), tone: "blue" });
  if (!s.available) badges.push({ label: "PENUH", tone: "muted" });
  return badges;
}
function serviceStats(s: Service) {
  return [
    <span key="booked">{s.soldQty} dipesan</span>,
    <span key="unit">{s.unitCount} unit</span>,
    <span key="lead">{s.leadTimeHours ? `Tunggu ${s.leadTimeHours} jam` : "Siap dipesan"}</span>,
  ];
}
function categoryKindInfo(kind: Category["kind"]) {
  if (kind === "SERVICE") return { tone: "jasa", label: "Jasa" };
  if (kind === "BOTH") return { tone: "semua", label: "Produk & Jasa" };
  return { tone: "produk", label: "Produk" };
}

export function HomePage() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [profile, setProfile] = useState<BumdesProfile | null>(null);
  const [highlights, setHighlights] = useState<KeunggulanItem[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [best, setBest] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [tab, setTab] = useState<Tab>("produk");

  useEffect(() => {
    let on = true;
    (async () => {
      try {
        const [b, lc, c, fp, bp, sv] = await Promise.all([
          getActiveBanners(), getLandingContent(), getCategories(),
          getProducts({ featured: true, page: 1, pageSize: 4, sort: "terbaru" }),
          getProducts({ page: 1, pageSize: 8, sort: "terlaris" }),
          getServices({ page: 1, pageSize: 4, sort: "terlaris" }),
        ]);
        if (!on) return;
        setBanners(b); setProfile(lc.profile); setHighlights(lc.content.keunggulan ?? []); setCats(c); setFeatured(fp.items); setBest(bp.items); setServices(sv.items);
      } catch (e) { if (on) setErr(getErrorMessage(e, "Gagal memuat beranda")); }
      finally { if (on) setLoading(false); }
    })();
    return () => { on = false; };
  }, []);

  const visibleCats = cats.filter((c) => isCategoryVisibleIn(c.kind, tab)).slice(0, 6);
  const dealItems = best.slice(0, 4);
  const trustIcons = [<SafetyCertificateOutlined />, <CheckCircleFilled />, <EnvironmentOutlined />, <ClockCircleOutlined />];
  const trustItems = highlights.length > 0
    ? highlights.map((h, i) => ({ icon: trustIcons[i % trustIcons.length], t: h.title, d: h.description }))
    : [
        { icon: <SafetyCertificateOutlined />, t: "Pembayaran Aman", d: "Midtrans & QRIS" },
        { icon: <CheckCircleFilled />, t: "Resmi BUMDes", d: "Produk terverifikasi" },
        { icon: <EnvironmentOutlined />, t: "Pengiriman Desa", d: "Ke alamat" },
        { icon: <ClockCircleOutlined />, t: "Layanan Responsif", d: "Pesanan terkoordinasi" },
      ];

  return (
    <div style={{ background: "#fff" }}>
      {err ? <div className="app-container" style={{ paddingTop: 16 }}><Alert type="error" showIcon message={err} /></div> : null}

      <section className="app-container" style={{ paddingTop: 24, paddingBottom: 8 }}>
        <div className="promo-hero">
          <div className="promo-hero-inner">
            <div>
              <div className="promo-eyebrow">{banners[0]?.title || `Pasar Resmi ${profile?.name || "BUMDes"}`}</div>
              <h1 className="promo-title">PENAWARAN<br />TERBAIK<br /><span className="gold">PRODUK DESA</span></h1>
              <p className="promo-desc">Belanja produk lokal dan layanan desa berkualitas. Harga transparan, pembayaran aman via Midtrans, produk diantar ke alamat Anda.</p>
              <div className="promo-actions">
                <Link to="/katalog" className="btn-view-all" style={{ padding: "14px 28px", fontSize: 14 }}>Belanja Sekarang <ArrowRightOutlined /></Link>
                <Link to="/jasa" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "14px 28px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.35)", color: "#fff", fontWeight: 600, textDecoration: "none" }}>Lihat Jasa</Link>
              </div>
              <div className="hero-dots"><span className="active" /><span /><span /><span /></div>
            </div>
            <div className="promo-visual">
              <div className="promo-visual-card">
                <img src="/illustration/hero.png" alt="Ilustrasi pasar BUMDes" />
              </div>
              <div className="promo-float" style={{ top: 24, right: 0 }}>
                <CheckCircleFilled style={{ color: "#2E7D32", marginRight: 6 }} /> Siap Diantar
                <small>Diantar ke alamat Anda</small>
              </div>
              <div className="promo-float" style={{ bottom: 24, left: 0 }}>
                <SafetyCertificateOutlined style={{ color: "#FFB800", marginRight: 6 }} /> Produk Terverifikasi
                <small>Resmi BUMDes</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <div className="app-container trust-strip-inner">
          {trustItems.map((it) => (
            <div key={it.t} className="trust-item"><span className="icon">{it.icon}</span><div>{it.t}<small>{it.d}</small></div></div>
          ))}
        </div>
      </div>

      <section className="section-gap">
        <div className="app-container">
          <div className="sec-head">
            <div>
              <h2 className="section-title">PILIH <span className="accent">KATEGORI UNGGULAN</span></h2>
              <p className="section-sub">Pilih kategori untuk menemukan produk atau jasa yang Anda butuhkan.</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className={`cat-pill${tab === "produk" ? " active" : ""}`} onClick={() => setTab("produk")}>Produk</button>
              <button className={`cat-pill${tab === "jasa" ? " active" : ""}`} onClick={() => setTab("jasa")}>Jasa</button>
            </div>
          </div>
          {loading ? <Skeleton active paragraph={{ rows: 4 }} /> : visibleCats.length === 0 ? (
            <div className="dashboard-empty-panel surface-card">
              <Empty description="Kategori belum tersedia" />
              <p className="section-sub">Kategori akan muncul setelah admin BUMDes menambahkan data.</p>
            </div>
          ) : (
            <div className="cat-grid">
              {visibleCats.map((category, index) => {
                const kind = categoryKindInfo(category.kind);
                return (
                  <Link
                    key={category.id}
                    to={`${catalogPathForTab(tab)}?categoryId=${encodeURIComponent(category.id)}`}
                    className={`cat-tile cat-tile--${kind.tone}`}
                  >
                    <span className="cat-tile-no">{String(index + 1).padStart(2, "0")}</span>
                    <span className="cat-tile-initial">{category.name.charAt(0).toUpperCase()}</span>
                    <span className="cat-tile-body">
                      <span className="cat-tile-kind">{kind.label}</span>
                      <span className="cat-tile-name">{category.name}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="section-gap" style={{ background: "#F5F6F8", borderTop: "1px solid #EFEFEF", borderBottom: "1px solid #EFEFEF" }}>
        <div className="app-container">
          <div className="deals-header">
            <div>
              <h2 className="section-title">PENAWARAN <span className="accent">HARI INI</span></h2>
              <p className="section-sub">Produk pilihan dengan nilai terbaik dari BUMDes.</p>
            </div>
            <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
              <div className="countdown">Data langsung dari katalog BUMDes</div>
              <Link to="/katalog?sort=terlaris" className="btn-view-all">Lihat Semua <ArrowRightOutlined /></Link>
            </div>
          </div>
          {loading ? <Skeleton active paragraph={{ rows: 6 }} /> : dealItems.length === 0 ? (
            <div className="dashboard-empty-panel surface-card">
              <Empty description="Produk pilihan belum tersedia" />
              <Link to="/katalog"><Button type="primary">Lihat Katalog</Button></Link>
            </div>
          ) : (
            <div className="product-grid product-grid--four">
              {dealItems.map((p, idx) => (
                <MarketCard key={p.id} title={p.name} eyebrow={p.categoryName} price={price(p)} pricePrefix={p.hasVariants && p.effectivePriceMin !== p.effectivePriceMax ? "Mulai dari" : undefined} priceSuffix={`/${p.unit}`}
                  imageUrl={pCover(p)} fallbackIcon={<ShopOutlined />}
                  badges={productBadges(p, idx)}
                  rating={{ average: p.ratingAverage, count: p.ratingCount }}
                  stats={productStats(p)}
                  ctaLabel="Lihat Detail"
                  unavailable={!p.available}
                  onClick={() => nav(`/produk/${p.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section-gap">
        <div className="app-container">
          <div className="sec-head center">
            <div>
              <h2 className="section-title">JASA & <span className="accent">LAYANAN DESA</span></h2>
              <p className="section-sub" style={{ marginInline: "auto" }}>Sewa peralatan, aula, dan layanan keterampilan dengan tarif transparan.</p>
            </div>
          </div>
          {loading ? <Skeleton active /> : services.length === 0 ? (
            <div className="dashboard-empty-panel surface-card">
              <Empty description="Jasa BUMDes belum tersedia" />
              <Link to="/jasa"><Button type="primary">Lihat Jasa</Button></Link>
            </div>
          ) : (
            <div className="product-grid product-grid--four">
              {services.map((s) => (
                <MarketCard key={s.id} variant="service" title={s.name} eyebrow={s.categoryName} price={formatRupiah(s.effectivePriceMin)} pricePrefix="Mulai dari" priceSuffix={serviceSuffix(s)}
                  imageUrl={sCover(s)} fallbackIcon={<ToolOutlined />}
                  badges={serviceBadges(s)}
                  rating={{ average: s.ratingAverage, count: s.ratingCount }}
                  stats={serviceStats(s)}
                  ctaLabel="Pilih Jadwal"
                  unavailable={!s.available}
                  onClick={() => nav(`/jasa/${s.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="app-container" style={{ paddingBottom: 72 }}>
        <div className="promo-banner">
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#FFB800", marginBottom: 12 }}>BUMDes</div>
            <h3>Belanja Produk Desa,<br /><span style={{ color: "#FFB800" }}>Dukung Ekonomi Lokal.</span></h3>
            <p>Pembayaran aman via Midtrans. Produk diantar ke alamat Anda dan nota PDF tersedia setelah pembayaran.</p>
            <Link to="/katalog" className="btn-view-all">Jelajahi Katalog <ArrowRightOutlined /></Link>
          </div>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 220 }}>
            <div style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 20, padding: 28, width: "min(100%,340px)" }}>
              <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>Jam Operasional Layanan</div>
              <div style={{ color: "#fff", fontSize: 20, fontWeight: 800, marginTop: 8 }}>{profile?.name || "Kantor BUMDes"}</div>
              <div style={{ color: "rgba(255,255,255,0.78)", fontSize: 14, marginTop: 8, lineHeight: 1.7 }}>{profile?.address || "Alamat kantor BUMDes"}</div>
              <div style={{ color: "#FFB800", fontSize: 14, fontWeight: 700, marginTop: 12 }}>Jam: {profile?.pickupHours || "Hubungi BUMDes"}</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
