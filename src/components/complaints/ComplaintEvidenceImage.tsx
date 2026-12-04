import { useEffect, useState } from "react";
import { Image, Spin, Typography } from "antd";
import api from "../../api/client";

const { Text } = Typography;

interface ComplaintEvidenceImageProps {
  src: string;
  alt: string;
  height?: number | string;
}

function toApiPath(url: string) {
  if (url.startsWith("/api/")) return url.slice(4);
  if (url === "/api") return "/";
  return url;
}

export function ComplaintEvidenceImage({ src, alt, height = 160 }: ComplaintEvidenceImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    setResolvedSrc(null);
    setFailed(false);

    api
      .get<Blob>(toApiPath(src), { responseType: "blob" })
      .then((response) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(response.data);
        setResolvedSrc(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (failed) {
    return (
      <div
        className="flex items-center justify-center rounded-lg bg-slate-50 px-3 text-center"
        style={{ height }}
      >
        <Text type="secondary" className="text-xs">Bukti tidak dapat dimuat</Text>
      </div>
    );
  }

  if (!resolvedSrc) {
    return (
      <div
        className="flex items-center justify-center rounded-lg bg-slate-50"
        style={{ height }}
      >
        <Spin size="small" />
      </div>
    );
  }

  return (
    <Image
      src={resolvedSrc}
      alt={alt}
      width="100%"
      height={height}
      style={{ objectFit: "cover" }}
      rootClassName="block h-full w-full"
    />
  );
}
