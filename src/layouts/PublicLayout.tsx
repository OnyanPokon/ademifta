import { Badge, Button, Dropdown, Input, Space } from "antd";
import type { MenuProps } from "antd";
import {
  DashboardOutlined,
  DownOutlined,
  HistoryOutlined,
  LoginOutlined,
  LogoutOutlined,
  SearchOutlined,
  UserAddOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  StarOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { getCategories } from "../api/catalogApi";
import { getLandingContent } from "../api/siteApi";
import { catalogPathForTab, catalogPathFromLocation } from "../api/catalog";
import type { Category } from "../api/catalog";
import type { BumdesProfile } from "../api/site";

function BrandMark({ profile, light = false }: { profile: BumdesProfile | null; light?: boolean }) {
  const color = light ? "#fff" : undefined;
  const logoSrc = profile?.logoUrl || "/illustration/logo.png";
  return (
    <Link to="/" className="brand-mark" style={color ? { color } : undefined}>
      <span className="brand-icon" style={light || !profile?.logoUrl ? { background: "#fff", color: "#111" } : undefined}>
        <img src={logoSrc} alt={profile?.name || "BUMDes"} />
      </span>
      <span className="brand-name" style={color ? { color } : undefined}>BUMDes</span>
    </Link>
  );
}

function SiteFooter({ profile, footerNote }: { profile: BumdesProfile | null; footerNote: string }) {
  return (
    <footer className="site-footer">
      <div className="app-container">
        <div className="footer-grid">
          <div className="footer-brand">
            <BrandMark profile={profile} light />
            <p>{profile?.description || "Pasar resmi BUMDes untuk produk lokal dan layanan desa. Belanja mudah, aman, dan berdampak."}</p>
            {footerNote ? <p style={{ marginTop: 12 }}>{footerNote}</p> : null}
          </div>
          <div className="footer-col">
            <h4>Jelajahi</h4>
            <Link to="/">Beranda</Link>
            <Link to="/katalog">Produk</Link>
            <Link to="/jasa">Jasa</Link>
            <Link to="/keranjang">Keranjang</Link>
          </div>
          <div className="footer-col">
            <h4>Layanan</h4>
            <span>Pembayaran via Midtrans</span>
            <span>QRIS & Rekening Virtual</span>
            <span>Diantar ke alamat Anda</span>
            <span>Nota PDF setelah pembayaran</span>
          </div>
          <div className="footer-col">
            <h4>Kontak BUMDes</h4>
            <span style={{ color: "#fff", fontWeight: 600 }}>{profile?.name || "BUMDes"}</span>
            <span>{profile?.address || "Alamat layanan BUMDes"}</span>
            <span>Jam: {profile?.pickupHours || "Belum diatur"}</span>
            {profile?.contactWa ? <span style={{ color: "#FFB800", fontWeight: 600 }}>WA: {profile.contactWa}</span> : null}
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {profile?.name || "BUMDes"}. Semua hak dilindungi.</span>
          <div className="footer-badges">
            <span className="footer-badge">Aman via Midtrans</span>
            <span className="footer-badge">Diantar ke Alamat</span>
            <span className="footer-badge">Indonesia</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [profile, setProfile] = useState<BumdesProfile | null>(null);
  const [footerNote, setFooterNote] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [content, cats] = await Promise.all([getLandingContent(), getCategories()]);
        if (!mounted) return;
        setProfile(content.profile);
        setFooterNote(content.content.footerNote ?? "");
        setCategories(cats);
      } catch {
        if (mounted) setCategories([]);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearch(params.get("q") ?? "");
  }, [location.search]);

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const roleLabel: Record<string, string> = { admin: "Admin", pimpinan: "Pimpinan", pembeli: "Pembeli" };
  const initials = (user?.fullName ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "U";

  const accountMenu: MenuProps["items"] = user
    ? [
        ...(user.role === "admin" || user.role === "pimpinan"
          ? [
              ...(user.role === "admin" ? [{ key: "admin", icon: <DashboardOutlined />, label: <Link to="/admin">Kelola Situs</Link> }] : []),
              { key: "admin-orders", icon: <HistoryOutlined />, label: <Link to="/admin/pesanan">Pesanan Masuk</Link> },
              { key: "admin-reviews", icon: <StarOutlined />, label: <Link to="/admin/ulasan">Moderasi Ulasan</Link> },
              { key: "laporan", icon: <DashboardOutlined />, label: <Link to="/laporan">Ringkasan</Link> },
              ...(user.role === "admin" ? [{ key: "admin-accounts", icon: <TeamOutlined />, label: <Link to="/admin/akun">Manajemen Akun</Link> }] : []),
            ]
          : []),
        ...(user.role === "pembeli"
          ? [
              { key: "orders", icon: <HistoryOutlined />, label: <Link to="/pesanan">Pesanan Saya</Link> },
              { key: "area", icon: <ShopOutlined />, label: <Link to="/area-pembeli">Area Pembeli</Link> },
            ]
          : []),
        { key: "akun", icon: <UserOutlined />, label: <Link to="/akun">Akun Saya</Link> },
        { type: "divider" as const },
        { key: "logout", icon: <LogoutOutlined />, label: "Keluar", danger: true, onClick: handleLogout },
      ]
    : [];

  function onSearch(value: string) {
    const q = value.trim();
    const base = catalogPathFromLocation(location.pathname);
    navigate(q ? `${base}?q=${encodeURIComponent(q)}` : base);
  }

  const loginTo = `/masuk${location.pathname !== "/" ? `?redirect=${encodeURIComponent(location.pathname + location.search)}` : ""}`;
  const registerTo = `/daftar${location.pathname !== "/" ? `?redirect=${encodeURIComponent(location.pathname + location.search)}` : ""}`;
  const cartCount = user?.role === "pembeli" ? (cart?.totalQty ?? 0) : 0;
  const isHome = location.pathname === "/";
  const isProduk = location.pathname.startsWith("/katalog") || location.pathname.startsWith("/produk");
  const isJasa = location.pathname.startsWith("/jasa");

  return (
    <div className="public-shell" style={{ minHeight: "100vh", background: "#fff" }}>
      <header className="site-header">
        <div className="utility-bar">
          <div className="utility-bar-inner">
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <span className="min-w-0 truncate">Pasar Resmi {profile?.name || "BUMDes"}</span>
              <span className="utility-hide-mobile" style={{ opacity: 0.4 }}>|</span>
              <span className="utility-hide-mobile">Layanan: {profile?.pickupHours || "hubungi BUMDes"}</span>
            </div>
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <span className="utility-hide-mobile">Bayar aman via Midtrans</span>
              {user ? <span className="min-w-0 truncate" style={{ color: "#FFB800", fontWeight: 600 }}>Halo, {user.fullName.split(" ")[0]}</span> : <Link to={loginTo} style={{ color: "#FFB800", fontWeight: 600 }}>Masuk</Link>}
            </div>
          </div>
        </div>

        <div className="main-header-inner">
          <BrandMark profile={profile} />

          <div className="header-search">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onPressEnter={() => onSearch(search)}
              placeholder="Cari produk, jasa, atau kebutuhan desa..."
              allowClear
              suffix={
                <button onClick={() => onSearch(search)} aria-label="Cari" style={{ border: "none", background: "#111", color: "#fff", width: 34, height: 34, borderRadius: 999, cursor: "pointer", display: "grid", placeItems: "center" }}>
                  <SearchOutlined />
                </button>
              }
            />
          </div>

          <div className="header-actions">
            <Link to="/keranjang" aria-label="Keranjang" className="header-icon-btn">
              <Badge count={cartCount} size="small" showZero={false} color="#E53935">
                <ShoppingCartOutlined style={{ fontSize: 20, color: "#111" }} />
              </Badge>
            </Link>
            {user ? (
              <Dropdown menu={{ items: accountMenu }} placement="bottomRight" trigger={["click"]}>
                <button className="profile-control" type="button" aria-haspopup="menu" aria-label={`Menu akun ${user.fullName}`}>
                  <span className="profile-avatar" aria-hidden>{initials}</span>
                  <span className="profile-meta">
                    <span className="profile-name">{user.fullName.split(" ")[0]}</span>
                    <span className="profile-role">{roleLabel[user.role]}</span>
                  </span>
                  <DownOutlined className="profile-caret" aria-hidden />
                </button>
              </Dropdown>
            ) : (
              <Space size={8}>
                <Link to={loginTo} aria-label="Masuk ke akun">
                  <Button className="header-auth-btn" icon={<LoginOutlined />}>Masuk</Button>
                </Link>
                <Link to={registerTo} aria-label="Daftar akun baru">
                  <Button className="header-auth-btn" type="primary" icon={<UserAddOutlined />}>Daftar</Button>
                </Link>
              </Space>
            )}
          </div>
        </div>

        <div className="category-bar">
          <div className="category-bar-inner">
            <Link to="/" className={`cat-pill${isHome ? " active" : ""}`}>Beranda</Link>
            <Link to="/katalog" className={`cat-pill${isProduk ? " active" : ""}`}>Produk</Link>
            <Link to="/jasa" className={`cat-pill${isJasa ? " active" : ""}`}>Jasa & Sewa</Link>
            <Link to="/katalog?featured=1" className="cat-pill outline">Unggulan</Link>
            {categories.slice(0, 5).map((c) => (
              <Link key={c.id} to={`${catalogPathForTab(c.kind === "SERVICE" ? "jasa" : "produk")}?categoryId=${encodeURIComponent(c.id)}`} className="cat-pill outline">{c.name}</Link>
            ))}
          </div>
        </div>
      </header>

      <main><Outlet /></main>
      <SiteFooter profile={profile} footerNote={footerNote} />
    </div>
  );
}
