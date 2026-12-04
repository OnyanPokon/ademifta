import type { ReactNode } from "react";
import { Button, Card, Space, Table, Typography } from "antd";
import type { TableProps } from "antd";
import { ArrowLeftOutlined, ArrowRightOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";

const { Text, Title } = Typography;

export const dashboardCardClass = "rounded-xl border border-slate-200/80 bg-white shadow-sm";
export const dashboardSectionClass = `${dashboardCardClass} overflow-hidden`;

export interface DashboardHeaderAction {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  type?: "primary" | "default";
  loading?: boolean;
}

interface DashboardPageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  badge?: ReactNode;
}

export function DashboardPageHeader({
  eyebrow,
  title,
  description,
  actions,
  onBack,
  backLabel = "Kembali",
  badge,
}: DashboardPageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        {onBack ? (
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={onBack}
            aria-label={backLabel}
            className="mt-1 shrink-0"
          />
        ) : null}
        <div className="min-w-0">
          {eyebrow ? (
            <Text className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {eyebrow}
            </Text>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <Title level={3} className="mb-1! font-bold tracking-tight text-slate-900">
              {title}
            </Title>
            {badge}
          </div>
          {description ? (
            <Text className="block text-sm leading-relaxed text-slate-500">{description}</Text>
          ) : null}
        </div>
      </div>
      {actions ? <Space wrap className="dashboard-header-actions shrink-0">{actions}</Space> : null}
    </div>
  );
}

interface DashboardHeroProps {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  icon?: ReactNode;
  meta?: ReactNode[];
  actions?: ReactNode;
  tone?: "blue" | "dark";
}

export function DashboardHero({
  eyebrow,
  title,
  description,
  icon,
  meta,
  actions,
  tone = "blue",
}: DashboardHeroProps) {
  return (
    <section className={`dashboard-hero ${tone === "dark" ? "dashboard-hero--dark" : ""}`.trim()}>
      <div className="dashboard-hero-content">
        <div className="min-w-0">
          {eyebrow ? <div className="dashboard-hero-eyebrow">{eyebrow}</div> : null}
          <h1 className="dashboard-hero-title">{title}</h1>
          {description ? <p className="dashboard-hero-description">{description}</p> : null}
          {meta && meta.length > 0 ? (
            <div className="dashboard-hero-meta">
              {meta.map((item, index) => <span key={index} className="dashboard-hero-chip">{item}</span>)}
            </div>
          ) : null}
        </div>
        <div className="dashboard-hero-side">
          {icon ? <div className="dashboard-hero-icon">{icon}</div> : null}
          {actions ? <div className="dashboard-hero-actions">{actions}</div> : null}
        </div>
      </div>
    </section>
  );
}

interface DashboardQuickActionProps {
  to: string;
  icon: ReactNode;
  title: string;
  description: string;
  tone?: "blue" | "gold" | "green";
}

export function DashboardQuickAction({ to, icon, title, description, tone = "blue" }: DashboardQuickActionProps) {
  return (
    <Link to={to} className={`dashboard-action-card dashboard-action-card--${tone}`}>
      <span className="dashboard-action-icon">{icon}</span>
      <span className="dashboard-action-copy">
        <span className="dashboard-action-title">{title}</span>
        <span className="dashboard-action-description">{description}</span>
      </span>
      <ArrowRightOutlined className="dashboard-action-arrow" />
    </Link>
  );
}

export function DashboardInfoRow({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="dashboard-info-row">
      <span className="dashboard-info-label">{label}</span>
      <span className="dashboard-info-value">{value}</span>
    </div>
  );
}

interface DashboardSectionCardProps {
  title?: ReactNode;
  description?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyPadding?: number;
}

export function DashboardSectionCard({
  title,
  description,
  extra,
  children,
  className = "",
  bodyPadding = 20,
}: DashboardSectionCardProps) {
  return (
    <Card
      variant="borderless"
      className={`${dashboardSectionClass} ${className}`.trim()}
      title={title ? (
        <span className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-slate-800">{title}</span>
          {description ? <span className="text-xs font-normal text-slate-500">{description}</span> : null}
        </span>
      ) : undefined}
      extra={extra}
      styles={{ body: { padding: bodyPadding } }}
    >
      {children}
    </Card>
  );
}

export interface DashboardStatItem {
  label: ReactNode;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  accent?: "blue" | "green" | "amber" | "rose";
  trend?: ReactNode;
}

const statAccentMap: Record<NonNullable<DashboardStatItem["accent"]>, { text: string; bg: string }> = {
  blue: { text: "text-blue-600", bg: "bg-blue-50" },
  green: { text: "text-[var(--success)]", bg: "bg-[var(--success-soft)]" },
  amber: { text: "text-amber-600", bg: "bg-amber-50" },
  rose: { text: "text-rose-600", bg: "bg-rose-50" },
};

export function DashboardStatCard({ label, value, hint, icon, accent = "blue", trend }: DashboardStatItem) {
  const tone = statAccentMap[accent];
  return (
    <Card variant="borderless" className={`${dashboardCardClass} transition-shadow hover:shadow-md`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-500">{label}</div>
          <div className="dashboard-stat-value mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</div>
          {hint ? <div className="mt-1.5 text-xs text-slate-400">{hint}</div> : null}
          {trend ? <div className="mt-2">{trend}</div> : null}
        </div>
        {icon ? <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone.bg} ${tone.text} text-lg`}>{icon}</div> : null}
      </div>
    </Card>
  );
}

export function DashboardStatGrid({
  items,
  columns = 4,
}: {
  items: DashboardStatItem[];
  columns?: 4 | 6;
}) {
  const gridClass =
    columns === 6
      ? "grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6"
      : "grid grid-cols-2 gap-4 lg:grid-cols-4";
  return (
    <div className={`dashboard-stat-grid ${gridClass}`}>
      {items.map((item, index) => (
        <DashboardStatCard key={index} {...item} />
      ))}
    </div>
  );
}

interface DashboardTableCardProps {
  title?: ReactNode;
  extra?: ReactNode;
  toolbar?: ReactNode;
  tableProps: TableProps<any>;
  className?: string;
}

export function DashboardTableCard({
  title,
  extra,
  toolbar,
  tableProps,
  className = "",
}: DashboardTableCardProps) {
  return (
    <Card
      variant="borderless"
      className={`${dashboardSectionClass} ${className}`.trim()}
      title={title ? <span className="text-sm font-semibold text-slate-800">{title}</span> : undefined}
      extra={extra}
      styles={{ body: { padding: 0 } }}
    >
      {toolbar ? <div className="border-b border-slate-100 bg-slate-50/50 p-4 sm:p-5">{toolbar}</div> : null}
      <div className="p-3 sm:p-4">
        <Table size="small" {...tableProps} />
      </div>
    </Card>
  );
}
