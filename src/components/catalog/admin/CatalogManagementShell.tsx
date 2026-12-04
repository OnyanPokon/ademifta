import type { ReactNode } from "react";
import { DashboardPageHeader, DashboardStatGrid } from "../../dashboard/ui";
import type { DashboardStatItem } from "../../dashboard/ui";

export type CatalogStat = DashboardStatItem;

interface CatalogManagementShellProps {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
  stats: CatalogStat[];
  children: ReactNode;
}

export function CatalogManagementShell({
  eyebrow,
  title,
  description,
  action,
  stats,
  children,
}: CatalogManagementShellProps) {
  return (
    <div className="space-y-4">
      <DashboardPageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={action}
      />
      <DashboardStatGrid items={stats} />
      {children}
    </div>
  );
}
