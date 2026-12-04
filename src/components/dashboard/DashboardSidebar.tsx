import { useEffect, useMemo, useState } from "react";
import { Menu } from "antd";
import type { MenuProps } from "antd";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  dashboardNavItems,
  filterNavItems,
  getPageMeta,
  type DashboardNavItem,
} from "../../config/dashboardNavigation";

type AntdMenuItem = NonNullable<MenuProps["items"]>[number];

function toMenuItem(item: DashboardNavItem): AntdMenuItem {
  return {
    key: item.path ?? item.key,
    icon: item.icon,
    label: item.path ? <Link to={item.path}>{item.label}</Link> : item.label,
    children: item.children?.map(toMenuItem),
  };
}

export function DashboardSidebar({ collapsed }: { collapsed: boolean }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const active = useMemo(
    () => getPageMeta(pathname, search, user?.role),
    [pathname, search, user?.role],
  );
  const items = useMemo(
    () => filterNavItems(dashboardNavItems, user?.role).map(toMenuItem),
    [user?.role],
  );
  const [openKeys, setOpenKeys] = useState<string[]>(active.openKeys);
  const activeOpenKeys = active.openKeys.join("|");

  useEffect(() => {
    setOpenKeys(activeOpenKeys ? activeOpenKeys.split("|") : []);
  }, [activeOpenKeys]);

  return (
    <Menu
      className="dashboard-sidebar-menu !border-r-0 !bg-transparent"
      mode="inline"
      items={items}
      selectedKeys={active.selectedPath ? [active.selectedPath] : []}
      openKeys={collapsed ? [] : openKeys}
      onOpenChange={(keys) => setOpenKeys(keys)}
      inlineCollapsed={collapsed}
      inlineIndent={14}
    />
  );
}
