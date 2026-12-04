import { useState } from "react";
import { App, Button, Form, Input, Select, Typography, Upload } from "antd";
import type { UploadChangeParam, UploadFile } from "antd/es/upload";
import { UploadOutlined } from "@ant-design/icons";
import {
  createComplaint,
  uploadComplaintEvidence,
  type Complaint,
  type ComplaintCategory,
  type StoredFile,
} from "../../api/complaints";
import { getErrorMessage } from "../../api/client";

const { Text, Title } = Typography;

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_FILES = 3;

const CATEGORY_OPTIONS: { value: ComplaintCategory; label: string }[] = [
  { value: "BARANG_TIDAK_DITERIMA", label: "Barang tidak diterima" },
  { value: "BARANG_RUSAK", label: "Barang rusak" },
  { value: "LAINNYA", label: "Lainnya" },
];

interface ComplaintFormProps {
  orderId: string;
  onSuccess?: (complaint: Complaint) => void;
}

interface ComplaintFormValues {
  category: ComplaintCategory;
  description: string;
  evidence: UploadFile[];
}

function validateEvidence(file: File): string | null {
  if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
    return "Gunakan format JPG, PNG, atau WebP";
  }
  if (file.size > MAX_FILE_SIZE) {
    return "Ukuran maksimal 2 MB per file";
  }
  return null;
}

function normalizeEvidence(fileList: UploadFile[]): UploadFile[] {
  const accepted: UploadFile[] = [];
  for (const item of fileList) {
    if (accepted.length >= MAX_FILES) break;
    const file = item.originFileObj;
    if (!file || !validateEvidence(file)) accepted.push(item);
  }
  return accepted;
}

export function ComplaintForm({ orderId, onSuccess }: ComplaintFormProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<ComplaintFormValues>();
  const [submitting, setSubmitting] = useState(false);

  function handleEvidenceChange(info: UploadChangeParam<UploadFile>) {
    const accepted = normalizeEvidence(info.fileList);
    const acceptedUids = new Set(accepted.map((item) => item.uid));
    for (const item of info.fileList) {
      if (acceptedUids.has(item.uid)) continue;
      const file = item.originFileObj;
      const reason = file ? validateEvidence(file) ?? `Maksimal ${MAX_FILES} gambar bukti` : null;
      if (reason) message.error(`${file?.name ?? "Berkas"}: ${reason}`);
    }
  }

  async function handleSubmit(values: ComplaintFormValues) {
    const evidence = normalizeEvidence(values.evidence ?? []);
    if (evidence.length === 0) {
      message.warning("Tambahkan minimal 1 gambar bukti");
      return;
    }

    setSubmitting(true);
    try {
      const fileResults: StoredFile[] = [];
      for (const item of evidence) {
        const file = item.originFileObj;
        if (!file) throw new Error("Berkas bukti tidak ditemukan. Silakan unggah ulang.");
        const reason = validateEvidence(file);
        if (reason) throw new Error(`${file.name}: ${reason}`);
        fileResults.push(await uploadComplaintEvidence(file));
      }

      const complaint = await createComplaint(orderId, {
        category: values.category,
        description: values.description.trim(),
        evidence: fileResults.map((file) => ({
          imageKey: file.key,
          imageUrl: file.url,
          originalName: file.originalName,
          mimeType: file.mimeType as "image/jpeg" | "image/png" | "image/webp",
          size: file.size,
        })),
      });

      form.resetFields();
      message.success("Laporan berhasil dikirim");
      onSuccess?.(complaint);
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal mengirim laporan"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <Title level={5} className="mb-4! text-slate-900">
        Laporkan Masalah Pesanan
      </Title>
      <Text className="mb-5 block text-sm text-slate-500">
        Ceritakan kendala Anda dan sertakan bukti agar dapat kami tindaklanjuti.
      </Text>
      <Form<ComplaintFormValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ evidence: [] }}
        onFinish={handleSubmit}
      >
        <Form.Item
          name="category"
          label="Kategori masalah"
          rules={[{ required: true, message: "Pilih kategori masalah" }]}
        >
          <Select options={CATEGORY_OPTIONS} placeholder="Pilih kategori" />
        </Form.Item>

        <Form.Item
          name="description"
          label="Deskripsi"
          rules={[
            { required: true, message: "Deskripsi wajib diisi" },
            { min: 10, message: "Deskripsi minimal 10 karakter" },
            { max: 2000, message: "Deskripsi maksimal 2000 karakter" },
          ]}
        >
          <Input.TextArea
            rows={4}
            maxLength={2000}
            showCount
            placeholder="Jelaskan kendala yang terjadi (minimal 10 karakter)"
          />
        </Form.Item>

        <Form.Item
          name="evidence"
          label="Bukti gambar"
          valuePropName="fileList"
          getValueFromEvent={(info: UploadChangeParam<UploadFile>) => normalizeEvidence(info.fileList)}
          extra="JPG, PNG, atau WebP · maksimal 2 MB per file · 1–3 gambar"
          rules={[
            {
              validator: (_, value: UploadFile[]) => {
                const count = value?.length ?? 0;
                if (count < 1) return Promise.reject(new Error("Tambahkan minimal 1 gambar bukti"));
                if (count > MAX_FILES) return Promise.reject(new Error(`Maksimal ${MAX_FILES} gambar bukti`));
                return Promise.resolve();
              },
            },
          ]}
        >
          <Upload
            beforeUpload={() => false}
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            listType="picture"
            showUploadList={{ showPreviewIcon: true, showRemoveIcon: true }}
            onChange={handleEvidenceChange}
          >
            <Button icon={<UploadOutlined />} className="border-[#FFB800]! text-[#0B5ED7]!">
              Pilih gambar bukti
            </Button>
          </Upload>
        </Form.Item>

        <Form.Item className="mb-0!">
          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            className="font-semibold!"
            style={{ backgroundColor: "#0B5ED7", borderColor: "#0B5ED7" }}
          >
            Kirim laporan
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
}
