import { useState } from "react";
import { Drawer, Layout, Typography } from "antd";
import { Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { DashboardNavbar } from "../components/dashboard/DashboardNavbar";
import { DashboardSidebar } from "../components/dashboard/DashboardSidebar";

const { Sider, Content } = Layout;
const { Text } = Typography;

export function DashboardLayout() {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isBuyer = user?.role === "pembeli";
  const panelLabel = isBuyer ? "Area Pembeli" : "Panel BUMDes";

  return (
    <Layout className={`dashboard-shell ${isBuyer ? "dashboard-shell--buyer" : "dashboard-shell--admin"} min-h-screen bg-slate-100/60`}>
      <Sider
        theme="light"
        className="z-20 !border-r !border-slate-200/70 !bg-white"
        width={252}
        collapsedWidth={76}
        collapsed={collapsed}
        trigger={null}
        breakpoint="lg"
        onBreakpoint={(broken) => setCollapsed(broken)}
      >
        <div className={`flex h-16 items-center border-b border-slate-100 ${collapsed ? "justify-center px-2" : "gap-3 px-5"}`}>
          <img src="/illustration/logo.png" alt="Logo BUMDes" className="h-14 w-14 shrink-0 rounded-xl bg-white object-contain p-1" />
          {!collapsed ? (
            <div className="min-w-0">
              <div className="truncate text-[15px] font-semibold leading-tight tracking-tight text-slate-900">BUMDes</div>
              <div className="text-[11px] leading-tight text-slate-400">{panelLabel}</div>
            </div>
          ) : null}
        </div>
        <div className="h-[calc(100vh-4rem)] overflow-y-auto px-3 py-4">
          <DashboardSidebar collapsed={collapsed} />
        </div>
      </Sider>
      {isBuyer ? (
        <Drawer
          title={panelLabel}
          placement="left"
          width={280}
          open={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
          className="dashboard-mobile-drawer"
          styles={{ body: { padding: 12 } }}
        >
          <div
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) setMobileNavOpen(false);
            }}
          >
            <DashboardSidebar collapsed={false} />
          </div>
        </Drawer>
      ) : null}
      <Layout className="min-w-0 !bg-transparent">
        <DashboardNavbar
          collapsed={collapsed}
          onToggle={() => setCollapsed((value) => !value)}
          showMobileToggle={isBuyer}
          onMobileToggle={() => setMobileNavOpen(true)}
        />
        <Content className="dashboard-content min-h-[calc(100vh-4rem)] p-5 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
