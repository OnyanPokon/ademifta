import type { ReactNode } from "react";
import { DashboardFilterBar } from "../../dashboard/DashboardFilterBar";

interface CatalogToolbarProps {
  search: string;
  placeholder: string;
  onSearchChange: (value: string) => void;
  filters: ReactNode[];
  onReset: () => void;
  resultLabel?: string;
  activeFilterCount?: number;
}

export function CatalogToolbar({
  search,
  placeholder,
  onSearchChange,
  filters,
  onReset,
  resultLabel,
  activeFilterCount = 0,
}: CatalogToolbarProps) {
  return (
    <DashboardFilterBar
      search={search}
      searchPlaceholder={placeholder}
      onSearchChange={onSearchChange}
      filters={filters}
      activeFilterCount={activeFilterCount}
      resultLabel={resultLabel}
      onReset={onReset}
    />
  );
}
