import { Avatar, Breadcrumb, Button, Dropdown, Typography } from "antd";
import type { MenuProps } from "antd";
import {
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  ShoppingOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { getPageMeta } from "../../config/dashboardNavigation";

const { Text } = Typography;

const roleLabel: Record<string, string> = {
  admin: "Admin",
  pimpinan: "Pimpinan",
  pembeli: "Pembeli",
};

interface DashboardNavbarProps {
  collapsed: boolean;
  onToggle: () => void;
  showMobileToggle?: boolean;
  onMobileToggle?: () => void;
}

export function DashboardNavbar({ collapsed, onToggle, showMobileToggle = false, onMobileToggle }: DashboardNavbarProps) {
  const { user, logout } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const meta = getPageMeta(pathname, search, user?.role);

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const profileMenu: MenuProps["items"] = [
    {
      key: "account",
      icon: <UserOutlined />,
      label: <Link to="/akun">Akun Saya</Link>,
    },
    {
      key: "marketplace",
      icon: <ShoppingOutlined />,
      label: <Link to="/">Kembali ke Beranda BUMDes</Link>,
    },
    { type: "divider" },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Keluar",
      danger: true,
      onClick: () => void handleLogout(),
    },
  ];

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-slate-200/70 bg-white/95 px-5 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="text"
          className={showMobileToggle ? "dashboard-desktop-toggle hidden md:inline-flex" : undefined}
          aria-label={collapsed ? "Buka menu" : "Tutup menu"}
          icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={onToggle}
        />
        {showMobileToggle ? (
          <Button
            type="text"
            className="dashboard-mobile-toggle md:hidden"
            aria-label="Buka menu navigasi"
            icon={<MenuOutlined />}
            onClick={onMobileToggle}
          />
        ) : null}
        <Breadcrumb
          className="min-w-0 truncate text-sm"
          items={meta.crumbs.map((crumb, index) => ({
            key: `${crumb.label}-${index}`,
            title: crumb.path ? <Link to={crumb.path}>{crumb.label}</Link> : crumb.label,
          }))}
        />
      </div>

      <Dropdown menu={{ items: profileMenu }} placement="bottomRight" trigger={["click"]} overlayClassName="[&_.ant-dropdown-menu]:!p-1.5 [&_.ant-dropdown-menu]:!rounded-xl [&_.ant-dropdown-menu]:!shadow-lg">
        <button
          type="button"
          className="group flex shrink-0 cursor-pointer items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 text-left transition hover:border-slate-300 hover:shadow-sm"
        >
          <Avatar size={30} icon={<UserOutlined />} className="!bg-slate-800 !text-white" />
          <span className="hidden min-w-0 md:block">
            <span className="block max-w-36 truncate text-[13px] font-medium leading-tight text-slate-700">{user?.fullName ?? "Akun"}</span>
            <span className="block text-[11px] leading-tight text-slate-400">{user?.role ? roleLabel[user.role] ?? user.role : "Pengguna"}</span>
          </span>
          <svg className="hidden h-4 w-4 text-slate-400 transition group-hover:text-slate-600 md:block" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" /></svg>
        </button>
      </Dropdown>
    </header>
  );
}
