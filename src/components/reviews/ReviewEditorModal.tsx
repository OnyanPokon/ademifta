import { useEffect } from "react";
import { Form, Input, Modal, Rate, Typography } from "antd";
import type { Review, ReviewInput } from "../../api/reviews";

const { Text } = Typography;

export function ReviewEditorModal({
  open,
  itemLabel,
  initial,
  loading = false,
  onCancel,
  onSubmit,
}: {
  open: boolean;
  itemLabel: string;
  initial: Review | null;
  loading?: boolean;
  onCancel: () => void;
  onSubmit: (input: ReviewInput) => void | Promise<void>;
}) {
  const [form] = Form.useForm<ReviewInput>();

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      rating: initial?.rating ?? 5,
      comment: initial?.comment ?? "",
    });
  }, [open, initial, form]);

  return (
    <Modal
      open={open}
      title={initial ? "Edit Ulasan" : "Tulis Ulasan"}
      okText={initial ? "Simpan Perubahan" : "Kirim Ulasan"}
      cancelText="Batal"
      confirmLoading={loading}
      centered
      width="min(560px, calc(100vw - 24px))"
      styles={{ body: { maxHeight: "min(72vh, 560px)", overflowY: "auto" } }}
      onCancel={onCancel}
      onOk={() => {
        void form.submit();
      }}
    >
      <Form form={form} layout="vertical" onFinish={(values) => void onSubmit(values)}>
        <Form.Item label="Item">
          <Text>{itemLabel}</Text>
        </Form.Item>
        <Form.Item name="rating" label="Rating" rules={[{ required: true, message: "Pilih rating terlebih dahulu" }]}>
          <Rate />
        </Form.Item>
        <Form.Item
          name="comment"
          label="Ulasan"
          rules={[{ required: true, min: 3, max: 2000, message: "Ulasan minimal 3 karakter" }]}
        >
          <Input.TextArea rows={5} showCount maxLength={2000} placeholder="Bagikan pengalaman Anda tentang item ini" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
