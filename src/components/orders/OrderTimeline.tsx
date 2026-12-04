import { Empty, Tag, Timeline, Typography } from "antd";
import type { OrderEvent } from "../../api/cartOrders";
import { actorLabel, eventLabel, statusLabel } from "./orderStatus";
import { formatDateTime } from "../../utils/format";

const { Text } = Typography;

const eventColor: Record<string, string> = {
  DIBUAT: "blue",
  STATUS: "processing",
  PELUNASAN: "green",
  PEMBATALAN_PASCA_BAYAR: "red",
  PENINJAUAN_DITANGANI: "gold",
  PENGANTARAN_DITANDAI: "blue",
  PENYELESAIAN_PEMBELI: "green",
  PENYELESAIAN_AUTO: "green",
  KOMPLAIN_DIBUAT: "red",
  KOMPLAIN_DISELESAIKAN: "green",
};

function describeTransition(from: OrderEvent["fromStatus"], to: OrderEvent["toStatus"]) {
  if (from && to) return `${statusLabel(from)} → ${statusLabel(to)}`;
  if (to) return statusLabel(to);
  if (from) return `Dari ${statusLabel(from)}`;
  return null;
}

export function OrderTimeline({ events = [] }: { events?: OrderEvent[] }) {
  if (events.length === 0) return <Empty description="Belum ada riwayat proses" image={Empty.PRESENTED_IMAGE_SIMPLE} />;

  return (
    <Timeline
      items={events.map((event) => {
        const changed = describeTransition(event.fromStatus, event.toStatus);
        return {
          key: event.id,
          color: eventColor[event.eventType] || "grey",
          children: (
            <div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <Text strong>{eventLabel(event.eventType)}</Text>
                <Tag>{actorLabel(event.actorRole)}</Tag>
                <Text type="secondary" style={{ fontSize: 12 }}>{formatDateTime(event.createdAt)}</Text>
              </div>
              {changed ? <div style={{ marginTop: 4 }}><Text type="secondary">{changed}</Text></div> : null}
              {event.note ? <div style={{ marginTop: 2 }}><Text>{event.note}</Text></div> : null}
            </div>
          ),
        };
      })}
    />
  );
}
