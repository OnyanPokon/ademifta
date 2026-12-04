import { useEffect, useRef, useState, type ReactNode } from "react";
import { Alert, Button, Empty, Input, Select, Skeleton } from "antd";
import { CloseOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";

export type CatalogTab = "produk" | "jasa";

export function useCatalogSearch(value: string, onCommit: (value: string) => void) {
  const [search, setSearch] = useState(value);
  const committedRef = useRef(value);
  const commitRef = useRef(onCommit);
  useEffect(() => { commitRef.current = onCommit; }, [onCommit]);
  useEffect(() => { setSearch(value); committedRef.current = value; }, [value]);
  useEffect(() => {
    if (search === committedRef.current) return;
    const timer = window.setTimeout(() => { committedRef.current = search; commitRef.current(search); }, 350);
    return () => window.clearTimeout(timer);
  }, [search, value]);
  return [search, setSearch] as const;
}

export function CatalogHero({ eyebrow, title, description, highlights = [] }: { eyebrow: string; title: string; description: string; highlights?: ReactNode[] }) {
  return (
    <section className="catalog-hero">
      <div className="app-container catalog-hero-inner">
        <div className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-amber-300">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
        {highlights.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {highlights.map((item, index) => (
              <span key={index} className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">{item}</span>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

type FilterProps = {
  tab: CatalogTab; categories: { id: string; name: string }[]; categoryId: string; sort: string; featured: boolean; hasActiveFilters: boolean;
  lowPriceLabel: string; highPriceLabel: string;
  onTabChange: (tab: CatalogTab) => void; onCategoryChange: (v: string | undefined) => void; onSortChange: (v: string) => void; onFeaturedChange: (v: boolean) => void; onReset: () => void;
};

export function CatalogFilterPanel(props: FilterProps) {
  return (
    <aside className="filter-panel">
      <div className="filter-title">Filter</div>
      <div className="filter-group">
        <span className="filter-label">Jelajahi</span>
        <div className="flex gap-2">
          {(["produk", "jasa"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={`cat-pill flex-1 justify-center${props.tab === tab ? " active" : ""}`}
              onClick={() => props.onTabChange(tab)}
            >
              {tab === "produk" ? "Produk" : "Jasa"}
            </button>
          ))}
        </div>
      </div>
      <div className="filter-group">
        <span className="filter-label">Kategori</span>
        <button type="button" className={`filter-option${!props.categoryId ? " active" : ""}`} onClick={() => props.onCategoryChange(undefined)}>Semua kategori</button>
        {props.categories.map((category) => (
          <button key={category.id} type="button" className={`filter-option${props.categoryId === category.id ? " active" : ""}`} onClick={() => props.onCategoryChange(category.id)}>{category.name}</button>
        ))}
      </div>
      <div className="filter-group">
        <span className="filter-label">Penawaran</span>
        <button type="button" className={`filter-option${props.featured ? " active" : ""}`} onClick={() => props.onFeaturedChange(!props.featured)}>{props.featured ? "Unggulan saja" : "Tampilkan unggulan"}</button>
      </div>
      <div className="filter-group">
        <span className="filter-label">Urutkan</span>
        <Select
          value={props.sort}
          className="w-full"
          onChange={props.onSortChange}
          options={[
            { value: "terbaru", label: "Terbaru" },
            { value: "terlaris", label: "Terlaris" },
            { value: "harga_terendah", label: props.lowPriceLabel },
            { value: "harga_tertinggi", label: props.highPriceLabel },
          ]}
        />
      </div>
      {props.hasActiveFilters ? <Button block icon={<ReloadOutlined />} onClick={props.onReset}>Reset Filter</Button> : null}
    </aside>
  );
}

export function CatalogToolbar({ search, placeholder, total, noun, activeFilters, onSearchChange, onSearch, onReset }: {
  search: string; placeholder: string; total: number; noun: string; activeFilters: { label: string; onRemove: () => void }[];
  onSearchChange: (value: string) => void; onSearch: (value: string) => void; onReset: () => void;
}) {
  return (
    <div>
      <div className="catalog-toolbar">
        <div className="search-wrap">
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            onPressEnter={() => onSearch(search)}
            placeholder={placeholder}
            prefix={<SearchOutlined className="text-slate-400" />}
            allowClear
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="result-count">Menampilkan <strong>{total}</strong> {noun}</span>
          {activeFilters.length > 0 ? <Button size="small" type="text" icon={<ReloadOutlined />} onClick={onReset}>Bersihkan</Button> : null}
        </div>
      </div>
      {activeFilters.length > 0 ? (
        <div className="active-filters">
          {activeFilters.map((filter) => (
            <span className="filter-tag" key={filter.label}>
              {filter.label}
              <button type="button" aria-label={`Hapus ${filter.label}`} onClick={filter.onRemove}><CloseOutlined /></button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function CatalogState({ loading, error, isEmpty, emptyText, onReset, skeletonCount = 6, children }: {
  loading: boolean; error: string | null; isEmpty: boolean; emptyText: string; onReset: () => void; skeletonCount?: number; children: ReactNode;
}) {
  if (loading) {
    return (
      <div className="product-grid">
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <div key={index} className="surface-card p-4"><Skeleton active paragraph={{ rows: 4 }} /></div>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {error ? <Alert type="error" showIcon message={error} /> : null}
      {isEmpty ? (
        <div className="dashboard-empty-panel surface-card">
          <SearchOutlined className="text-4xl text-slate-300" />
          <h3>Belum ada hasil</h3>
          <p>{emptyText}</p>
          <Button type="primary" icon={<ReloadOutlined />} onClick={onReset}>Reset Filter</Button>
        </div>
      ) : children}
    </div>
  );
}

export function CatalogStatStrip({ items }: { items: { icon: ReactNode; label: string; value: string }[] }) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="surface-card flex items-center gap-3 px-4 py-3.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-lg text-blue-600">{item.icon}</span>
          <span className="flex min-w-0 flex-col">
            <strong className="truncate text-sm text-slate-900">{item.value}</strong>
            <span className="text-xs text-slate-500">{item.label}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function CatalogHelpCard({ title, description, actions }: { title: string; description: string; actions: ReactNode }) {
  return (
    <div className="surface-card mt-8 flex flex-wrap items-center justify-between gap-4 bg-slate-50 p-6">
      <div>
        <div className="mb-1 text-base font-bold text-slate-900">{title}</div>
        <div className="text-sm text-slate-600">{description}</div>
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}
