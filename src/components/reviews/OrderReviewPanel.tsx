import { useEffect, useState } from "react";
import { Alert, App, Button, List, Rate, Skeleton, Space, Tag, Typography } from "antd";
import { createReview, getMyReviews, updateReview } from "../../api/reviewsApi";
import { isReviewableOrderStatus } from "../../api/reviews";
import type { Review, ReviewInput } from "../../api/reviews";
import type { Order, OrderItem } from "../../api/cartOrders";
import { getErrorMessage } from "../../api/client";
import { reviewItemLabel } from "./reviewFormat";
import { ReviewEditorModal } from "./ReviewEditorModal";

const { Text } = Typography;

export function OrderReviewPanel({ order }: { order: Order }) {
  const { message } = App.useApp();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState<{ item: OrderItem; review: Review | null } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getMyReviews(order.id)
      .then((data) => {
        if (active) {
          setReviews(data);
        }
      })
      .catch((err) => {
        if (active) message.error(getErrorMessage(err, "Gagal memuat ulasan pesanan"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [order.id, reloadKey, message]);

  const reviewByItem = new Map(reviews.map((review) => [review.orderItemId, review]));
  const reviewableItems = order.items.filter((item) => item.productId || item.serviceId);
  const canReview = isReviewableOrderStatus(order.status);

  async function handleSubmit(input: ReviewInput) {
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.review) {
        await updateReview(editing.review.id, input);
        message.success("Ulasan diperbarui");
      } else {
        await createReview({ orderItemId: editing.item.id, ...input });
        message.success("Terima kasih, ulasan Anda telah dikirim");
      }
      setEditing(null);
      setReloadKey((value) => value + 1);
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal menyimpan ulasan"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
      <div className="mb-4 text-[15px] font-semibold text-slate-900">Ulasan Pesanan</div>
      {!canReview ? (
        <Alert
          type="info"
          showIcon
          message="Ulasan dapat dibuat setelah pesanan selesai"
          description="Setelah pesanan selesai, Anda dapat menilai dan mengulas setiap item di sini."
          style={{ marginBottom: 16 }}
        />
      ) : null}
      {loading ? (
        <Skeleton active paragraph={{ rows: 2 }} />
      ) : reviewableItems.length === 0 ? (
        <Text type="secondary">Tidak ada item yang dapat diulas.</Text>
      ) : (
        <List
          dataSource={reviewableItems}
          renderItem={(item) => {
            const review = reviewByItem.get(item.id) ?? null;
            return (
              <List.Item key={item.id} style={{ alignItems: "flex-start" }}>
                <List.Item.Meta
                  title={
                    <Space wrap size={8}>
                      <Text strong>{reviewItemLabelFromItem(item)}</Text>
                      {review ? <Rate disabled size="small" value={review.rating} /> : null}
                      {review?.hidden ? <Tag color="red">Disembunyikan</Tag> : null}
                    </Space>
                  }
                  description={
                    <Space direction="vertical" size={4} style={{ width: "100%" }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {review ? review.comment : "Belum ada ulasan untuk item ini."}
                      </Text>
                      {review?.adminReply ? (
                        <Text type="secondary" style={{ fontSize: 12 }}>Balasan BUMDes: {review.adminReply}</Text>
                      ) : null}
                      {canReview ? (
                        <Button size="small" type={review ? "default" : "primary"} onClick={() => setEditing({ item, review })}>
                          {review ? "Edit ulasan" : "Beri ulasan"}
                        </Button>
                      ) : null}
                    </Space>
                  }
                />
              </List.Item>
            );
          }}
        />
      )}
      <ReviewEditorModal
        open={editing !== null}
        itemLabel={editing ? reviewItemLabelFromItem(editing.item) : ""}
        initial={editing?.review ?? null}
        loading={saving}
        onCancel={() => setEditing(null)}
        onSubmit={(input) => void handleSubmit(input)}
      />
    </div>
  );
}

function reviewItemLabelFromItem(item: OrderItem): string {
  return reviewItemLabel({
    productNameSnapshot: item.productNameSnapshot,
    variantNameSnapshot: item.variantNameSnapshot,
    serviceNameSnapshot: item.serviceNameSnapshot,
    duration: item.duration,
    durationMode: item.durationMode,
  });
}
