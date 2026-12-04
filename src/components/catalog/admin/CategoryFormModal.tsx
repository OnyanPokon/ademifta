import { useEffect } from "react";
import { App, Form, Input, Modal, Select } from "antd";
import type { Category, CategoryKind } from "../../../api/catalog";
import { createCategory, updateCategory } from "../../../api/catalogApi";
import { getErrorMessage } from "../../../api/client";

interface CategoryFormModalProps {
  open: boolean;
  category: Category | null;
  onClose: () => void;
  onSaved: () => void;
}

const KIND_OPTIONS: { value: CategoryKind; label: string }[] = [
  { value: "PRODUCT", label: "Produk" },
  { value: "SERVICE", label: "Jasa" },
  { value: "BOTH", label: "Produk & Jasa" },
];

export function CategoryFormModal({
  open,
  category,
  onClose,
  onSaved,
}: CategoryFormModalProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      name: category?.name ?? "",
      kind: category?.kind ?? "PRODUCT",
    });
  }, [category, form, open]);

  async function handleFinish(values: { name: string; kind: CategoryKind }) {
    try {
      if (category) {
        await updateCategory(category.id, values.name);
        message.success("Kategori diperbarui");
      } else {
        await createCategory(values.name, values.kind);
        message.success("Kategori ditambahkan");
      }
      onSaved();
      onClose();
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal menyimpan kategori"));
    }
  }

  return (
    <Modal
      open={open}
      title={category ? "Edit kategori" : "Tambah kategori"}
      okText={category ? "Simpan perubahan" : "Tambah kategori"}
      cancelText="Batal"
      onCancel={onClose}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={handleFinish}>
        <Form.Item name="name" label="Nama kategori" rules={[{ required: true, message: "Nama kategori wajib diisi" }]}>
          <Input className="w-full" placeholder="Contoh: Makanan & Minuman" />
        </Form.Item>
        <Form.Item
          name="kind"
          label="Jenis kategori"
          rules={[{ required: true, message: "Pilih jenis kategori" }]}
          extra={category ? "Jenis kategori tidak diubah saat mengedit." : undefined}
        >
          <Select className="w-full" options={KIND_OPTIONS} disabled={!!category} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
