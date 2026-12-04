import { useState, type ReactNode } from "react";
import { Badge, Button, Drawer, Input, Space } from "antd";
import { FilterOutlined, SearchOutlined } from "@ant-design/icons";

interface DashboardFilterBarProps {
  search?: string;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  onSearch?: () => void;
  filters?: ReactNode[];
  activeFilterCount?: number;
  resultLabel?: string;
  note?: string;
  onReset?: () => void;
  onApply?: () => void;
  action?: ReactNode;
  drawerTitle?: string;
}

export function DashboardFilterBar({
  search,
  searchPlaceholder = "Cari data",
  onSearchChange,
  onSearch,
  filters = [],
  activeFilterCount = 0,
  resultLabel,
  note,
  onReset,
  onApply,
  action,
  drawerTitle = "Filter",
}: DashboardFilterBarProps) {
  const [open, setOpen] = useState(false);
  const hasSearch = search !== undefined && onSearchChange;
  const hasFilters = filters.length > 0;

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {hasSearch ? (
            <Input
              allowClear
              value={search}
              prefix={<SearchOutlined className="text-slate-400" />}
              placeholder={searchPlaceholder}
              onChange={(e) => onSearchChange(e.target.value)}
              onPressEnter={onSearch}
              className="w-full sm:max-w-xs"
            />
          ) : null}
          {hasFilters ? (
            <Badge count={activeFilterCount} size="small">
              <Button icon={<FilterOutlined />} onClick={() => setOpen(true)}>
                Filter
              </Button>
            </Badge>
          ) : null}
          {resultLabel && !hasFilters ? <span className="text-xs text-slate-500">{resultLabel}</span> : null}
        </div>
        {action ? <Space wrap className="shrink-0">{action}</Space> : null}
      </div>

      {hasFilters ? (
        <Drawer
          title={drawerTitle}
          placement="right"
          open={open}
          onClose={() => setOpen(false)}
          width={420}
          footer={
            <div className="flex items-center justify-between gap-3">
              <Button onClick={() => { onReset?.(); }}>{`Atur ulang`}</Button>
              <Button type="primary" onClick={() => { onApply?.(); setOpen(false); }}>Terapkan</Button>
            </div>
          }
        >
          <div className="flex flex-col gap-5">
            {filters.map((field, index) => (
              <div key={index}>{field}</div>
            ))}
            {resultLabel || note ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                {resultLabel ? <div>{resultLabel}</div> : null}
                {note ? <div className={resultLabel ? "mt-1 text-xs text-slate-500" : ""}>{note}</div> : null}
              </div>
            ) : null}
          </div>
        </Drawer>
      ) : null}
    </>
  );
}
