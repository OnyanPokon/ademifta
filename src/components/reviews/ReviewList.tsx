import { StarFilled } from "@ant-design/icons";
import { Avatar, Empty, List, Rate, Space, Tag, Typography } from "antd";
import type { Review } from "../../api/reviews";
import { formatDate } from "../../utils/format";
import { reviewItemLabel } from "./reviewFormat";

const { Paragraph, Text } = Typography;

export function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<Text type="secondary">Belum ada ulasan untuk ditampilkan.</Text>} />;
  }

  return (
    <List
      dataSource={reviews}
      renderItem={(review) => (
        <List.Item key={review.id} style={{ alignItems: "flex-start", paddingBlock: 16 }}>
          <List.Item.Meta
            avatar={
              <Avatar
                icon={<StarFilled />}
                style={{ backgroundColor: review.hidden ? "#f1f5f9" : "#fff7e6", color: review.hidden ? "#94a3b8" : "#d48806" }}
              />
            }
            title={
              <Space wrap size={8}>
                <Text strong>{review.reviewerName}</Text>
                <Rate disabled size="small" value={review.rating} />
                {review.hidden ? <Tag color="red">Disembunyikan</Tag> : null}
              </Space>
            }
            description={
              <Space direction="vertical" size={4} style={{ width: "100%" }}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {reviewItemLabel(review.itemSnapshot)} • {formatDate(review.createdAt)}
                  {review.updatedAt !== review.createdAt ? " • diedit" : ""}
                </Text>
                <Paragraph style={{ margin: 0, whiteSpace: "pre-wrap", color: "#334155" }}>{review.comment}</Paragraph>
                {review.adminReply ? (
                  <div style={{ borderLeft: "3px solid #1677ff", paddingLeft: 12, background: "#f8fafc", borderRadius: 8 }}>
                    <Text strong style={{ fontSize: 12 }}>Balasan BUMDes</Text>
                    <Paragraph style={{ margin: "4px 0 0", whiteSpace: "pre-wrap", color: "#475569" }}>
                      {review.adminReply}
                    </Paragraph>
                  </div>
                ) : null}
              </Space>
            }
          />
        </List.Item>
      )}
    />
  );
}
