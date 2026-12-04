import { useId } from "react";
import { Empty, Tooltip, Typography } from "antd";
import type { TrendBucket } from "../../api/analytics";
import { formatCompactRupiah, formatRupiah } from "../../utils/format";

const { Text } = Typography;

const WIDTH = 720;
const HEIGHT = 240;
const PADDING = { top: 18, right: 18, bottom: 40, left: 72 };
const PLOT_WIDTH = WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = HEIGHT - PADDING.top - PADDING.bottom;

export function AnalyticsTrendChart({ data }: { data: TrendBucket[] }) {
  const gradientId = `analytics-trend-${useId().replace(/:/g, "")}`;
  if (data.length === 0) return <Empty description="Belum ada data tren pada periode ini" />;

  const max = Math.max(1, ...data.map((bucket) => bucket.omzet));
  const x = (index: number) => data.length === 1
    ? PADDING.left + PLOT_WIDTH / 2
    : PADDING.left + (index * PLOT_WIDTH) / (data.length - 1);
  const y = (value: number) => PADDING.top + PLOT_HEIGHT - (value / max) * PLOT_HEIGHT;
  const points = data.map((bucket, index) => `${x(index)},${y(bucket.omzet)}`).join(" ");
  const areaPoints = `${PADDING.left},${PADDING.top + PLOT_HEIGHT} ${points} ${x(data.length - 1)},${PADDING.top + PLOT_HEIGHT}`;
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  const lastIndex = data.length - 1;

  return (
    <div className="text-slate-500">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width="100%" role="img" aria-label="Grafik tren omzet">
        <defs>
          <linearGradient id={gradientId} className="text-blue-600" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity={0.28} className="text-blue-600" />
            <stop offset="100%" stopColor="currentColor" stopOpacity={0.02} className="text-blue-600" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => {
          const tickY = y(max * tick);
          return (
            <g key={tick}>
              <line
                x1={PADDING.left}
                x2={WIDTH - PADDING.right}
                y1={tickY}
                y2={tickY}
                className="text-slate-200"
                stroke="currentColor"
                strokeDasharray={tick === 0 ? undefined : "4 4"}
              />
              <text x={PADDING.left - 8} y={tickY + 4} textAnchor="end" fontSize={10} fill="currentColor" className="text-slate-400">
                {formatCompactRupiah(max * tick)}
              </text>
            </g>
          );
        })}
        <polygon points={areaPoints} className="text-blue-600" fill={`url(#${gradientId})`} />
        <polyline points={points} fill="none" className="text-blue-600" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
        {data.map((bucket, index) => (
          <Tooltip
            key={bucket.key}
            title={`${bucket.label}: ${formatRupiah(bucket.omzet)} • ${bucket.transactionCount} transaksi berbayar • ${bucket.totalOrders} pesanan`}
          >
            <circle
              cx={x(index)}
              cy={y(bucket.omzet)}
              r={data.length > 40 ? 2 : 3.5}
              className="cursor-pointer fill-white stroke-blue-600"
              strokeWidth={2}
            />
          </Tooltip>
        ))}
        {data.map((bucket, index) => {
          if (data.length > 12 && index !== 0 && index !== lastIndex && index % Math.ceil(data.length / 6) !== 0) return null;
          return (
            <text
              key={`label-${bucket.key}`}
              x={x(index)}
              y={HEIGHT - 14}
              textAnchor={index === 0 ? "start" : index === lastIndex ? "end" : "middle"}
              fontSize={10}
              fill="currentColor"
            >
              {bucket.label}
            </text>
          );
        })}
      </svg>
      <Text type="secondary" className="text-xs">
        Titik kosong tetap ditampilkan agar periode tanpa transaksi terlihat.
      </Text>
    </div>
  );
}
