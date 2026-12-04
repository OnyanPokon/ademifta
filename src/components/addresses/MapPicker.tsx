import { useEffect, useRef } from "react";
import * as L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Button } from "antd";
import { ExportOutlined } from "@ant-design/icons";
import "leaflet/dist/leaflet.css";

const DEFAULT_LATITUDE = -6.2;
const DEFAULT_LONGITUDE = 106.8;
const DEFAULT_ZOOM = 13;

const markerIcon = L.divIcon({
  className: "map-picker-icon",
  html: '<span style="display:block;width:16px;height:16px;border-radius:9999px;background:#0B5ED7;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.35);"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface MapPickerProps {
  latitude: number | null;
  longitude: number | null;
  zoom?: number;
  onChange: (point: { latitude: number; longitude: number; zoom: number; mapUrl: string }) => void;
}

interface Point {
  latitude: number;
  longitude: number;
}

function buildMapUrl(zoom: number, latitude: number, longitude: number) {
  return `https://www.openstreetmap.org/#map=${zoom}/${latitude}/${longitude}`;
}

function MapViewSync({ latitude, longitude, zoom }: { latitude: number | null; longitude: number | null; zoom: number }) {
  const map = useMap();

  useEffect(() => {
    if (latitude === null || longitude === null) return;
    const center = map.getCenter();
    if (Math.abs(center.lat - latitude) < 1e-6 && Math.abs(center.lng - longitude) < 1e-6 && map.getZoom() === zoom) return;
    map.setView([latitude, longitude], zoom, { animate: false });
  }, [latitude, longitude, zoom, map]);

  return null;
}

function MapInteraction({
  latitude,
  longitude,
  onChange,
}: {
  latitude: number | null;
  longitude: number | null;
  onChange: MapPickerProps["onChange"];
}) {
  const map = useMap();
  const pointRef = useRef<Point | null>(
    latitude !== null && longitude !== null ? { latitude, longitude } : null,
  );

  useEffect(() => {
    if (latitude === null || longitude === null) {
      pointRef.current = null;
      return;
    }
    pointRef.current = { latitude, longitude };
  }, [latitude, longitude]);

  useMapEvents({
    click(event) {
      const point = { latitude: event.latlng.lat, longitude: event.latlng.lng };
      pointRef.current = point;
      const currentZoom = map.getZoom();
      onChange({ ...point, zoom: currentZoom, mapUrl: buildMapUrl(currentZoom, point.latitude, point.longitude) });
    },
    zoomend() {
      const point = pointRef.current;
      if (!point) return;
      const currentZoom = map.getZoom();
      onChange({ ...point, zoom: currentZoom, mapUrl: buildMapUrl(currentZoom, point.latitude, point.longitude) });
    },
  });

  return null;
}

export function MapPicker({ latitude, longitude, zoom, onChange }: MapPickerProps) {
  const hasPoint = latitude !== null && longitude !== null;
  const currentZoom = zoom ?? DEFAULT_ZOOM;
  const center: [number, number] = [
    latitude ?? DEFAULT_LATITUDE,
    longitude ?? DEFAULT_LONGITUDE,
  ];
  const mapUrl = hasPoint ? buildMapUrl(currentZoom, latitude, longitude) : null;

  return (
    <div className="space-y-2">
      <div className="h-56 w-full overflow-hidden rounded-xl border border-slate-200 sm:h-80 lg:h-96">
        <MapContainer
          center={center}
          zoom={currentZoom}
          maxZoom={19}
          scrollWheelZoom={false}
          className="map-picker-map h-full w-full"
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <MapViewSync latitude={latitude} longitude={longitude} zoom={currentZoom} />
          <MapInteraction latitude={latitude} longitude={longitude} onChange={onChange} />
          {hasPoint ? <Marker position={[latitude, longitude]} icon={markerIcon} interactive={false} /> : null}
        </MapContainer>
      </div>
      {mapUrl ? (
        <Button
          type="link"
          size="small"
          className="!px-0"
          icon={<ExportOutlined />}
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Buka di OpenStreetMap
        </Button>
      ) : null}
    </div>
  );
}
