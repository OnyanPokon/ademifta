import type { ReactNode } from "react";
import {
  AppstoreOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  HistoryOutlined,
  SettingOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import type { UserRole } from "../api/types";

export interface DashboardNavItem {
  key: string;
  label: string;
  path?: string;
  icon?: ReactNode;
  roles?: UserRole[];
  children?: DashboardNavItem[];
}

export interface DashboardCrumb {
  label: string;
  path?: string;
}

export const dashboardNavItems: DashboardNavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    path: "/laporan",
    icon: <DashboardOutlined />,
    roles: ["admin", "pimpinan"],
  },
  {
    key: "operasional",
    label: "Operasional",
    icon: <AppstoreOutlined />,
    roles: ["admin", "pimpinan"],
    children: [
      { key: "pesanan", label: "Pesanan Masuk", path: "/admin/pesanan" },
      { key: "komplain", label: "Laporan Komplain", path: "/admin/komplain" },
      { key: "ulasan", label: "Moderasi Ulasan", path: "/admin/ulasan" },
    ],
  },
  {
    key: "kelola-situs",
    label: "Kelola Situs",
    path: "/admin",
    icon: <SettingOutlined />,
    roles: ["admin"],
    children: [
      { key: "profil", label: "Profil BUMDes", path: "/admin?tab=profile" },
      { key: "banner", label: "Banner Carousel", path: "/admin?tab=banners" },
      { key: "konten", label: "Konten Landing", path: "/admin?tab=content" },
    ],
  },
  {
    key: "katalog",
    label: "Katalog",
    icon: <DatabaseOutlined />,
    roles: ["admin"],
    children: [
      { key: "katalog-produk", label: "Produk", path: "/admin/produk" },
      { key: "katalog-jasa", label: "Jasa", path: "/admin/jasa" },
      { key: "katalog-kategori", label: "Kategori", path: "/admin/kategori" },
    ],
  },
  {
    key: "akun-manajemen",
    label: "Manajemen Akun",
    path: "/admin/akun",
    icon: <TeamOutlined />,
    roles: ["admin"],
  },
  {
    key: "aktivitas",
    label: "Aktivitas",
    icon: <HistoryOutlined />,
    roles: ["pembeli"],
    children: [
      { key: "pesanan-saya", label: "Pesanan Saya", path: "/pesanan" },
      { key: "daftar-alamat", label: "Daftar Alamat", path: "/akun/alamat" },
      { key: "area-pembeli", label: "Area Pembeli", path: "/area-pembeli" },
    ],
  },

];

export function dashboardHome(role?: UserRole): string {
  return role === "pembeli" ? "/area-pembeli" : "/laporan";
}

export function filterNavItems(items: DashboardNavItem[], role?: UserRole): DashboardNavItem[] {
  return items
    .filter((item) => !item.roles || (role ? item.roles.includes(role) : false))
    .map((item) =>
      item.children
        ? { ...item, children: filterNavItems(item.children, role) }
        : item,
    )
    .filter((item) => !item.children || item.children.length > 0);
}

function matchesPath(itemPath: string, pathname: string, search: string): boolean {
  const [path, query = ""] = itemPath.split("?");
  if (path !== pathname) return false;
  if (!query) return true;
  const expected = new URLSearchParams(query);
  const actual = new URLSearchParams(search);
  return Array.from(expected.entries()).every(([key, value]) => actual.get(key) === value);
}

interface NavMatch {
  item: DashboardNavItem;
  ancestors: DashboardNavItem[];
}

function findNavMatch(
  items: DashboardNavItem[],
  pathname: string,
  search: string,
  ancestors: DashboardNavItem[] = [],
): NavMatch | null {
  for (const item of items) {
    if (item.children) {
      const match = findNavMatch(item.children, pathname, search, [...ancestors, item]);
      if (match) return match;
    }
    if (item.path && matchesPath(item.path, pathname, search)) {
      return { item, ancestors };
    }
  }
  return null;
}

function resolveActivePath(pathname: string): string {
  if (pathname === "/laporan/pimpinan") return "/laporan";
  if (pathname.startsWith("/admin/pesanan/")) return "/admin/pesanan";
  if (pathname.startsWith("/admin/komplain/")) return "/admin/komplain";
  if (/^\/admin\/produk\/(tambah|[^/]+\/edit)$/.test(pathname)) return "/admin/produk";
  if (/^\/admin\/jasa\/(tambah|[^/]+\/edit)$/.test(pathname)) return "/admin/jasa";
  if (/^\/laporan\/(produk|jasa)\//.test(pathname)) return "/laporan";
  if (/^\/jasa\/[^/]+\/booking$/.test(pathname)) return "/area-pembeli";
  if (pathname === "/checkout") return "/area-pembeli";
  return pathname;
}

export interface DashboardPageMeta {
  crumbs: DashboardCrumb[];
  title: string;
  selectedPath: string;
  openKeys: string[];
}

export function getPageMeta(
  pathname: string,
  search: string,
  role?: UserRole,
): DashboardPageMeta {
  const homePath = dashboardHome(role);
  const crumbs: DashboardCrumb[] = [
    { label: role === "pembeli" ? "Ringkasan" : "Dashboard", path: homePath },
  ];

  if (/^\/admin\/pesanan\/[^/]+$/.test(pathname)) {
    return {
      crumbs: [
        ...crumbs,
        { label: "Operasional" },
        { label: "Pesanan Masuk", path: "/admin/pesanan" },
        { label: "Detail Pesanan" },
      ],
      title: "Detail Pesanan",
      selectedPath: "/admin/pesanan",
      openKeys: ["operasional"],
    };
  }

  if (/^\/admin\/komplain\/[^/]+$/.test(pathname)) {
    return {
      crumbs: [
        ...crumbs,
        { label: "Operasional" },
        { label: "Laporan Komplain", path: "/admin/komplain" },
        { label: "Detail Laporan" },
      ],
      title: "Detail Laporan",
      selectedPath: "/admin/komplain",
      openKeys: ["operasional"],
    };
  }

  const productFormMatch = pathname.match(/^\/admin\/produk\/(tambah|[^/]+\/edit)$/);
  if (productFormMatch) {
    const label = productFormMatch[1] === "tambah" ? "Tambah Produk" : "Edit Produk";
    return {
      crumbs: [...crumbs, { label: "Katalog" }, { label: "Produk", path: "/admin/produk" }, { label }],
      title: label,
      selectedPath: "/admin/produk",
      openKeys: ["katalog"],
    };
  }

  const serviceFormMatch = pathname.match(/^\/admin\/jasa\/(tambah|[^/]+\/edit)$/);
  if (serviceFormMatch) {
    const label = serviceFormMatch[1] === "tambah" ? "Tambah Jasa" : "Edit Jasa";
    return {
      crumbs: [...crumbs, { label: "Katalog" }, { label: "Jasa", path: "/admin/jasa" }, { label }],
      title: label,
      selectedPath: "/admin/jasa",
      openKeys: ["katalog"],
    };
  }

  const detailMatch = pathname.match(/^\/laporan\/(produk|jasa)\/[^/]+$/);
  if (detailMatch) {
    const label = detailMatch[1] === "produk" ? "Detail Produk" : "Detail Jasa";
    return {
      crumbs: [...crumbs, { label }],
      title: label,
      selectedPath: "/laporan",
      openKeys: [],
    };
  }

  if (/^\/jasa\/[^/]+\/booking$/.test(pathname)) {
    return {
      crumbs: [...crumbs, { label: "Booking Jasa" }],
      title: "Booking Jasa",
      selectedPath: "/area-pembeli",
      openKeys: ["aktivitas"],
    };
  }

  if (pathname === "/checkout") {
    return {
      crumbs: [...crumbs, { label: "Checkout" }],
      title: "Checkout",
      selectedPath: "/area-pembeli",
      openKeys: ["aktivitas"],
    };
  }

  const match = findNavMatch(dashboardNavItems, resolveActivePath(pathname), search);
  if (!match) {
    return { crumbs: [...crumbs, { label: "Halaman" }], title: "Halaman", selectedPath: "", openKeys: [] };
  }

  if (match.item.path !== homePath || match.item.label !== crumbs[0].label) {
    if (match.ancestors.length > 0) crumbs.push({ label: match.ancestors[0].label });
    crumbs.push({ label: match.item.label });
  }

  return {
    crumbs,
    title: match.item.label,
    selectedPath: match.item.path ?? match.item.key,
    openKeys: match.ancestors.map((item) => item.key),
  };
}
