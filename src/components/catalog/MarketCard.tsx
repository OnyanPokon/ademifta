import { useEffect, useState, type ReactNode } from "react";
import { ArrowRightOutlined, CalendarOutlined, ShoppingOutlined, StarFilled } from "@ant-design/icons";

type BadgeTone = "red" | "gold" | "blue" | "green" | "muted";
export type MarketBadge = { label: string; tone?: BadgeTone };

type Props = {
  variant?: "product" | "service";
  title: string;
  eyebrow?: ReactNode;
  imageUrl?: string;
  fallbackIcon?: ReactNode;
  badges?: MarketBadge[];
  rating?: { average?: number | null; count?: number };
  stats?: ReactNode[];
  pricePrefix?: string;
  price: ReactNode;
  priceSuffix?: ReactNode;
  ctaLabel?: string;
  unavailable?: boolean;
  onClick: () => void;
};

function Stars({ average, count }: { average?: number | null; count?: number }) {
  if (!count || !average) return <span className="mc-rating-empty">Belum ada ulasan</span>;
  const filled = Math.round(average);
  return (
    <span className="mc-rating">
      <span className="mc-stars">
        {Array.from({ length: 5 }, (_, i) => (
          <StarFilled key={i} className={i < filled ? "mc-star-filled" : "mc-star-empty"} />
        ))}
      </span>
      <strong>{average.toFixed(1)}</strong>
      <span className="mc-rating-count">({count})</span>
    </span>
  );
}

export function MarketCard({
  variant = "product",
  title,
  eyebrow,
  imageUrl,
  fallbackIcon,
  badges = [],
  rating,
  stats = [],
  pricePrefix,
  price,
  priceSuffix,
  ctaLabel,
  unavailable = false,
  onClick,
}: Props) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [imageUrl]);
  const isService = variant === "service";
  const showImage = Boolean(imageUrl) && !failed;

  return (
    <article
      className={`mc-card mc-card--${variant}${unavailable ? " mc-card--unavailable" : ""}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onClick(); }}
    >
      <div className="mc-media">
        {showImage ? (
          <img src={imageUrl} alt={title} loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <div className="mc-media-fallback">{fallbackIcon ?? (isService ? <CalendarOutlined /> : <ShoppingOutlined />)}</div>
        )}
        <div className="mc-badges">
          {badges.map((badge) => (
            <span key={badge.label} className={`mc-badge mc-badge--${badge.tone ?? "muted"}`}>{badge.label}</span>
          ))}
        </div>
        <span className="mc-kind">{isService ? "JASA" : "PRODUK"}</span>
      </div>

      <div className="mc-body">
        {eyebrow ? <div className="mc-eyebrow">{eyebrow}</div> : null}
        <h3 className="mc-title" title={title}>{title}</h3>
        {rating ? <Stars average={rating.average} count={rating.count} /> : null}
        {stats.length > 0 ? (
          <div className="mc-stats">
            {stats.map((stat, i) => <span key={i} className="mc-stat">{stat}</span>)}
          </div>
        ) : null}
        <div className="mc-spacer" />

        <div className="mc-price-block">
          {pricePrefix ? <span className="mc-price-prefix">{pricePrefix}</span> : null}
          <div className="mc-price-line">
            <strong>{price}</strong>
            {priceSuffix ? <span className="mc-price-suffix">{priceSuffix}</span> : null}
          </div>
        </div>

        <button
          type="button"
          className="mc-cta"
          disabled={unavailable}
          onClick={(e) => { e.stopPropagation(); onClick(); }}
        >
          {isService ? <CalendarOutlined /> : <ShoppingOutlined />}
          <span>{unavailable ? (isService ? "Tidak Tersedia" : "Stok Habis") : ctaLabel ?? (isService ? "Pilih Jadwal" : "Lihat Detail")}</span>
          <ArrowRightOutlined className="mc-cta-arrow" />
        </button>
      </div>
    </article>
  );
}
