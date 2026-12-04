import { useEffect, useState } from "react";
import { Alert, App, Button, Input, Modal, Rate, Select, Space, Tag, Typography } from "antd";
import type { TableProps } from "antd";
import {
  getAdminReviews,
  reviewTargetLabel,
  setReviewReply,
  setReviewVisibility,
} from "../api/reviewsApi";
import type { AdminReviewFilter, Review, ReviewTargetKind } from "../api/reviews";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../contexts/AuthContext";
import { formatDateTime } from "../utils/format";
import { reviewItemLabel } from "../components/reviews/reviewFormat";
import { DashboardPageHeader } from "../components/dashboard/ui";
import { DashboardFilterBar } from "../components/dashboard/DashboardFilterBar";
import { DashboardTableCard } from "../components/dashboard/DashboardTableCard";

const { Paragraph, Text } = Typography;

type HiddenFilter = "all" | "true" | "false";

export function AdminReviewsPage() {
  const { user } = useAuth();
  const { message } = App.useApp();
  const readOnly = user?.role === "pimpinan";
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filters, setFilters] = useState<AdminReviewFilter>({});
  const [kindFilter, setKindFilter] = useState<ReviewTargetKind | undefined>();
  const [hiddenFilter, setHiddenFilter] = useState<HiddenFilter>("all");
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [replying, setReplying] = useState<Review | null>(null);
  const [replyText, setReplyText] = useState("");
  const [savingReply, setSavingReply] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getAdminReviews(filters)
      .then((data) => {
        if (active) {
          setReviews(data);
          setError(null);
        }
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
  }, [filters]);

  function changeKind(value: ReviewTargetKind | undefined) {
    setKindFilter(value);
    setFilters((prev) => ({ ...prev, targetKind: value }));
  }

  function changeHidden(value: HiddenFilter) {
    setHiddenFilter(value);
    setFilters((prev) => ({ ...prev, hidden: value === "all" ? undefined : value === "true" }));
  }

  function applySearch() {
    setFilters((prev) => ({ ...prev, q: searchText.trim() || undefined }));
  }

  function replaceReview(updated: Review) {
    setReviews((prev) => prev.map((review) => (review.id === updated.id ? updated : review)));
  }

  async function handleVisibility(review: Review, hidden: boolean) {
    setSavingId(review.id);
    try {
      replaceReview(await setReviewVisibility(review.id, hidden));
      message.success(hidden ? "Ulasan disembunyikan" : "Ulasan ditampilkan kembali");
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal mengubah visibilitas ulasan"));
    } finally {
      setSavingId(null);
    }
  }

  function openReply(review: Review) {
    setReplying(review);
    setReplyText(review.adminReply ?? "");
  }

  async function submitReply() {
    if (!replying) return;
    const value = replyText.trim();
    if (value && value.length < 3) {
      message.warning("Balasan minimal 3 karakter");
      return;
    }
    setSavingReply(true);
    try {
      replaceReview(await setReviewReply(replying.id, value || null));
      setReplying(null);
      message.success(value ? "Balasan disimpan" : "Balasan dihapus");
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal menyimpan balasan"));
    } finally {
      setSavingReply(false);
    }
  }

  const columns: TableProps<Review>["columns"] = [
    {
      title: "Target",
      key: "target",
      render: (_, review) => (
        <Space direction="vertical" size={0}>
          <Space size={6}>
            <Tag color={review.targetKind === "SERVICE" ? "blue" : "default"}>{reviewTargetLabel(review.targetKind)}</Tag>
            <Text strong>{reviewItemLabel(review.itemSnapshot)}</Text>
          </Space>
          <Text type="secondary" className="text-xs">{formatDateTime(review.createdAt)}</Text>
        </Space>
      ),
    },
    {
      title: "Pembeli",
      key: "buyer",
      render: (_, review) => (
        <Space direction="vertical" size={0}>
          <Text>{review.reviewerName}</Text>
          <Text type="secondary" className="text-xs">{review.buyerPhone || "-"}</Text>
        </Space>
      ),
    },
    {
      title: "Rating",
      dataIndex: "rating",
      render: (value: number) => <Rate disabled size="small" value={value} />,
    },
    {
      title: "Ulasan",
      dataIndex: "comment",
      render: (value: string) => <Paragraph className="m-0! max-w-[320px] whitespace-pre-wrap">{value}</Paragraph>,
    },
    {
      title: "Status",
      key: "status",
      render: (_, review) => (
        <Space direction="vertical" size={4}>
          <Tag color={review.hidden ? "red" : "green"}>{review.hidden ? "Disembunyikan" : "Tampil"}</Tag>
          {review.adminReply ? <Tag color="blue">Dibalas</Tag> : null}
        </Space>
      ),
    },
    {
      title: "Aksi",
      key: "action",
      render: (_, review) =>
        readOnly ? (
          <Text type="secondary">Baca saja</Text>
        ) : (
          <Space size={4} wrap>
            <Button size="small" loading={savingId === review.id} onClick={() => void handleVisibility(review, !review.hidden)}>
              {review.hidden ? "Tampilkan" : "Sembunyikan"}
            </Button>
            <Button size="small" onClick={() => openReply(review)}>
              {review.adminReply ? "Edit Balasan" : "Balas"}
            </Button>
          </Space>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <DashboardPageHeader
        title="Moderasi Ulasan"
        description="Tinjau ulasan pembeli, sembunyikan konten yang tidak sesuai, dan berikan balasan resmi BUMDes."
      />
      {readOnly ? (
        <Alert type="info" showIcon message="Mode baca saja (Pimpinan)" description="Anda dapat melihat ulasan, namun tidak dapat mengubah visibilitas atau balasan." />
      ) : null}
      {error ? <Alert type="error" showIcon message={error} /> : null}
      <DashboardTableCard
        title="Daftar ulasan"
        toolbar={
          <DashboardFilterBar
            search={searchText}
            searchPlaceholder="Cari teks, nama, atau telepon"
            onSearchChange={setSearchText}
            onSearch={applySearch}
            activeFilterCount={[kindFilter, hiddenFilter !== "all"].filter(Boolean).length}
            resultLabel={`Menampilkan ${reviews.length} ulasan`}
            filters={[
              <div key="target"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Target</Text><Select className="w-full" allowClear placeholder="Semua target" value={kindFilter} onChange={changeKind} options={[{ value: "PRODUCT", label: "Produk" }, { value: "SERVICE", label: "Jasa" }]} /></div>,
              <div key="status"><Text className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">Status</Text><Select className="w-full" placeholder="Semua status" value={hiddenFilter} onChange={changeHidden} options={[{ value: "all", label: "Semua status" }, { value: "false", label: "Tampil" }, { value: "true", label: "Disembunyikan" }]} /></div>,
            ]}
            onReset={() => {
              setKindFilter(undefined);
              setHiddenFilter("all");
              setSearchText("");
              setFilters({});
            }}
          />
        }
        tableProps={{
          rowKey: "id",
          columns,
          dataSource: reviews,
          loading,
          pagination: { pageSize: 10, showSizeChanger: false },
          scroll: { x: 1000 },
        }}
      />
      <Modal
        open={replying !== null}
        title={replying?.adminReply ? "Edit Balasan BUMDes" : "Balas Ulasan"}
        okText="Simpan Balasan"
        cancelText="Batal"
        confirmLoading={savingReply}
        onCancel={() => setReplying(null)}
        onOk={() => void submitReply()}
      >
        {replying ? (
          <div className="flex w-full flex-col gap-2">
            <Text type="secondary">{replying.reviewerName}: {replying.comment}</Text>
            <Input.TextArea
              rows={5}
              maxLength={1000}
              showCount
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              placeholder="Tulis balasan resmi BUMDes. Kosongkan untuk menghapus balasan."
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
