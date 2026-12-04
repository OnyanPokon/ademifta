import { useEffect, useState } from "react";
import { Alert, Button, Pagination, Rate, Skeleton, Space, Typography } from "antd";
import { getProductReviews, getServiceReviews } from "../../api/reviewsApi";
import type { PublicReviewListResult, ReviewTargetKind } from "../../api/reviews";
import { getErrorMessage } from "../../api/client";
import { ReviewList } from "./ReviewList";

const { Text } = Typography;
const PAGE_SIZE = 6;

export function ReviewSection({
  targetKind,
  targetId,
}: {
  targetKind: ReviewTargetKind;
  targetId: string;
}) {
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<PublicReviewListResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPage(1);
  }, [targetKind, targetId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const request = targetKind === "PRODUCT"
      ? getProductReviews(targetId, { page, pageSize: PAGE_SIZE })
      : getServiceReviews(targetId, { page, pageSize: PAGE_SIZE });
    request
      .then((data) => {
        if (!active) return;
        setResult(data);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Gagal memuat ulasan"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [targetKind, targetId, page, reloadKey]);

  if (error) {
    return (
      <Alert
        type="error"
        showIcon
        message={error}
        action={<Button size="small" onClick={() => setReloadKey((value) => value + 1)}>Coba lagi</Button>}
      />
    );
  }

  if (loading && !result) {
    return <Skeleton active paragraph={{ rows: 4 }} />;
  }

  const summary = result?.summary ?? { ratingAverage: null, ratingCount: 0 };

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Space size={16} align="center">
        <Text strong style={{ fontSize: 32, lineHeight: 1 }}>
          {summary.ratingAverage === null ? "-" : summary.ratingAverage.toLocaleString("id-ID", { maximumFractionDigits: 1 })}
        </Text>
        <Space direction="vertical" size={0}>
          <Rate disabled allowHalf value={summary.ratingAverage ?? 0} />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {summary.ratingCount === 0 ? "Belum ada ulasan" : `${summary.ratingCount} ulasan terverifikasi`}
          </Text>
        </Space>
      </Space>
      <ReviewList reviews={result?.reviews ?? []} />
      {result && result.total > result.pageSize ? (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <Pagination
            current={result.page}
            total={result.total}
            pageSize={result.pageSize}
            showSizeChanger={false}
            onChange={setPage}
          />
        </div>
      ) : null}
    </Space>
  );
}
