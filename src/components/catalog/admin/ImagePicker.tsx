import { App, Button, Image, Typography, Upload } from "antd";
import { DeleteOutlined, StarOutlined, UploadOutlined } from "@ant-design/icons";
import type { AdminImageInput } from "../../../api/catalogAdmin";
import { getErrorMessage } from "../../../api/client";
import { uploadFile } from "../../../api/siteApi";

const { Text } = Typography;

interface ImagePickerProps {
  value: AdminImageInput[];
  onChange: (images: AdminImageInput[]) => void;
  disabled?: boolean;
  max?: number;
  label?: string;
}

export function ImagePicker({
  value,
  onChange,
  disabled = false,
  max = 8,
  label = "Foto",
}: ImagePickerProps) {
  const { message } = App.useApp();

  async function handleUpload(file: File) {
    if (disabled) return false;
    if (value.length >= max) {
      message.warning(`Maksimal ${max} foto`);
      return false;
    }
    try {
      const uploaded = await uploadFile(file);
      onChange([
        ...value,
        {
          imageKey: uploaded.key,
          imageUrl: uploaded.url,
          isPrimary: value.length === 0,
        },
      ]);
      message.success("Foto berhasil diunggah");
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal mengunggah foto"));
    }
    return false;
  }

  function setPrimary(index: number) {
    onChange(value.map((image, current) => ({ ...image, isPrimary: current === index })));
  }

  function removeImage(index: number) {
    const next = value.filter((_, current) => current !== index);
    if (next.length > 0 && !next.some((image) => image.isPrimary)) {
      next[0] = { ...next[0], isPrimary: true };
    }
    onChange(next);
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {value.map((image, index) => (
          <div
            className={`overflow-hidden rounded-xl border bg-white shadow-sm ${image.isPrimary ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200/80"}`}
            key={`${image.imageKey}-${index}`}
          >
            <div className="aspect-[4/3] overflow-hidden bg-slate-50">
              <Image
                src={image.imageUrl}
                width="100%"
                height="100%"
                className="h-full w-full object-cover"
                rootClassName="block h-full w-full"
              />
            </div>
            <div className="flex items-center gap-2 border-t border-slate-100 p-2">
              <Button
                size="small"
                type={image.isPrimary ? "primary" : "default"}
                icon={<StarOutlined />}
                disabled={disabled || image.isPrimary}
                onClick={() => setPrimary(index)}
                className={`flex-1 ${image.isPrimary ? "!border-[#0B5ED7] !bg-[#0B5ED7] !text-white disabled:!border-[#0B5ED7] disabled:!bg-[#0B5ED7] disabled:!text-white disabled:!opacity-100" : ""}`}
              >
                {image.isPrimary ? "Utama" : "Jadikan Utama"}
              </Button>
              <Button
                size="small"
                danger
                icon={<DeleteOutlined />}
                disabled={disabled}
                onClick={() => removeImage(index)}
                aria-label="Hapus foto"
              />
            </div>
          </div>
        ))}
        {!disabled && value.length < max ? (
          <Upload beforeUpload={handleUpload} showUploadList={false} accept="image/*">
            <button
              type="button"
              className="flex aspect-[4/3] min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 text-sm font-medium text-slate-600 transition hover:border-blue-400 hover:bg-blue-50/40 hover:text-blue-600"
            >
              <UploadOutlined className="text-lg" />
              <span>Unggah {label}</span>
            </button>
          </Upload>
        ) : null}
      </div>
      <Text className="block text-xs text-slate-500">
        {value.length}/{max} foto - foto pertama atau yang dipilih akan menjadi foto utama.
      </Text>
    </div>
  );
}
