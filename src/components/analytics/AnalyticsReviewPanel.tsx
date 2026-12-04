import { Empty, List, Progress, Rate, Space, Tag, Typography } from "antd";
import type { AnalyticsReview, ReviewSummary } from "../../api/analytics";
import { formatDateTime } from "../../utils/format";

const { Text, Paragraph } = Typography;

interface Props {
  summary: ReviewSummary;
  recent: AnalyticsReview[];
}

export function AnalyticsReviewPanel({ summary, recent }: Props) {
  return (
    <Space direction="vertical" size={16} className="w-full">
      <Space align="center" size={16} wrap>
        <div>
          <div className="text-3xl font-bold leading-none">
            {summary.ratingAverage === null ? "-" : summary.ratingAverage.toFixed(1)}
          </div>
          <Rate disabled allowHalf value={summary.ratingAverage ?? 0} className="text-base text-amber-400" />
          <div>
            <Text type="secondary">{summary.ratingCount} ulasan tampil</Text>
          </div>
        </div>
        <div className="min-w-[220px]">
          {summary.distribution.map((row) => (
            <Space key={row.rating} size={8} align="center" className="w-full">
              <Text className="inline-block w-7">
                {row.rating} <Rate disabled value={1} className="text-[10px] text-amber-400" />
              </Text>
              <Progress percent={summary.ratingCount ? Math.round((row.count / summary.ratingCount) * 100) : 0} showInfo={false} size="small" className="min-w-0 flex-1" />
              <Text type="secondary" className="inline-block w-7 text-right">{row.count}</Text>
            </Space>
          ))}
        </div>
        {summary.hiddenCount > 0 ? <Tag color="default">{summary.hiddenCount} ulasan disembunyikan</Tag> : null}
      </Space>
      {recent.length === 0 ? (
        <Empty description="Belum ada ulasan" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <List
          size="small"
          dataSource={recent}
          renderItem={(review) => (
            <List.Item>
              <List.Item.Meta
                title={
                  <Space wrap size={8}>
                    <Text strong>{review.reviewerName}</Text>
                    <Rate disabled value={review.rating} className="text-[13px] text-amber-400" />
                    <Text type="secondary" className="text-xs">{formatDateTime(review.createdAt)}</Text>
                    {review.hidden ? <Tag color="red">Disembunyikan</Tag> : null}
                  </Space>
                }
                description={
                  <div>
                    <Paragraph className="mb-1!">{review.comment}</Paragraph>
                    {review.adminReply ? <Text type="secondary">Balasan admin: {review.adminReply}</Text> : null}
                  </div>
                }
              />
            </List.Item>
          )}
        />
      )}
    </Space>
  );
}
