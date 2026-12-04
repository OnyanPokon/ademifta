import { StarFilled } from "@ant-design/icons";
import { Space, Typography } from "antd";
import { reviewRatingLabel } from "./reviewFormat";

const { Text } = Typography;

export function RatingBadge({
  ratingAverage,
  ratingCount,
}: {
  ratingAverage?: number | null;
  ratingCount?: number;
}) {
  const average = ratingAverage ?? null;
  const count = ratingCount ?? 0;
  if (count === 0 || average === null) {
    return <Text type="secondary" style={{ fontSize: 12 }}>Belum ada ulasan</Text>;
  }
  return (
    <Space size={4}>
      <StarFilled style={{ color: "#faad14" }} />
      <Text style={{ fontSize: 12 }}>{reviewRatingLabel(average, count)}</Text>
    </Space>
  );
}
