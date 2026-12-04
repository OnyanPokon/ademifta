import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  DatePicker,
  Descriptions,
  InputNumber,
  Segmented,
  Select,
  Skeleton,
  Tag,
  Typography,
  App,
} from "antd";
import { ArrowLeftOutlined, CalendarOutlined, CheckCircleFilled, ClockCircleOutlined, WalletOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { Link, useNavigate, useParams } from "react-router-dom";
import { checkoutBooking, getService, quoteBooking } from "../../api/serviceApi";
import type { BookingQuote, DurationMode, Service } from "../../api/service";
import { getErrorMessage } from "../../api/client";
import { formatRupiah, formatWib } from "../../utils/format";
import { DashboardHero, DashboardSectionCard } from "../../components/dashboard/ui";

const { Paragraph, Text } = Typography;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function wibToday() {
  return new Date(Date.now() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function toTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function modesOf(service: Service): DurationMode[] {
  const modes: DurationMode[] = [];
  if (service.hourlyEnabled) modes.push("jam");
  if (service.dailyEnabled) modes.push("hari");
  return modes.length ? modes : ["jam"];
}

function boundsOf(service: Service, mode: DurationMode) {
  return mode === "jam"
    ? { min: service.minHours ?? 1, max: service.maxHours ?? 24 }
    : { min: service.minDays ?? 1, max: service.maxDays ?? 365 };
}

function startOptions(service: Service, mode: DurationMode, duration: number) {
  const step = 60;
  const open = service.operatingHoursStart ? toMinutes(service.operatingHoursStart) : 0;
  const close = service.operatingHoursEnd ? toMinutes(service.operatingHoursEnd) : 24 * 60;
  const latest = mode === "jam" ? close - duration * 60 : close;
  const options: string[] = [];
  for (let minutes = open; minutes <= Math.min(close - 1, latest); minutes += step) {
    options.push(toTime(minutes));
  }
  return options.length ? options : [service.operatingHoursStart ?? "08:00"];
}

export function ServiceBookingPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { message } = App.useApp();
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<DurationMode>("jam");
  const [date, setDate] = useState(wibToday());
  const [startTime, setStartTime] = useState("08:00");
  const [duration, setDuration] = useState(1);
  const [quote, setQuote] = useState<BookingQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    getService(id)
      .then((data) => {
        if (!active) return;
        const modes = modesOf(data);
        const firstMode = modes[0];
        setService(data);
        setMode(firstMode);
        setDuration(boundsOf(data, firstMode).min);
        setStartTime(startOptions(data, firstMode, boundsOf(data, firstMode).min)[0] ?? "08:00");
        setError(null);
      })
      .catch((e) => { if (active) setError(getErrorMessage(e, "Jasa tidak ditemukan")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const options = useMemo(
    () => (service ? startOptions(service, mode, duration) : []),
    [service, mode, duration],
  );

  useEffect(() => {
    if (!options.includes(startTime)) setStartTime(options[0] ?? "08:00");
  }, [options, startTime]);

  const request = useMemo(
    () => (service ? { serviceId: service.id, mode, date, startTime, duration } : null),
    [service, mode, date, startTime, duration],
  );

  useEffect(() => {
    if (!request || !date || !startTime) return;
    let active = true;
    setQuote(null);
    setQuoteError(null);
    setQuoting(true);
    const timer = setTimeout(async () => {
      try {
        const result = await quoteBooking(request);
        if (active) setQuote(result);
      } catch (e) {
        if (active) setQuoteError(getErrorMessage(e, "Jadwal tidak tersedia"));
      } finally {
        if (active) setQuoting(false);
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [request, date, startTime]);

  async function submit() {
    if (!request) return;
    setSubmitting(true);
    try {
      const order = await checkoutBooking(request);
      message.success("Booking dibuat. Slot ditahan selama 24 jam; silakan lanjut pembayaran.");
      nav(`/pesanan/${order.id}`);
    } catch (e) {
      message.error(getErrorMessage(e, "Gagal membuat booking"));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <DashboardSectionCard><Skeleton active paragraph={{ rows: 10 }} /></DashboardSectionCard>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="space-y-4">
        <Alert type="error" showIcon message={error ?? "Jasa tidak ditemukan"} action={<Link to="/jasa"><Button>Kembali</Button></Link>} />
      </div>
    );
  }

  const bounds = boundsOf(service, mode);
  const modes = modesOf(service);

  return (
    <div className="space-y-4">
      <div className="mb-4">
        <Link to={`/jasa/${service.id}`} className="text-sm font-semibold text-blue-600">
          <ArrowLeftOutlined /> Kembali ke Detail Jasa
        </Link>
      </div>
      <DashboardHero
        eyebrow="Pembeli · Booking Jasa"
        title={`Booking ${service.name}`}
        description="Pilih jadwal, durasi, dan unit. Ketersediaan dicek langsung sebelum pesanan dibuat."
        icon={<CalendarOutlined />}
        meta={[<Text key="service">{service.categoryName}</Text>, <Text key="hold">Slot ditahan 24 jam</Text>]}
        actions={[
          <Link key="detail" to={`/jasa/${service.id}`}><Button>Lihat Detail Jasa</Button></Link>,
        ]}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <DashboardSectionCard title="Jadwal & Durasi">
            <Segmented
              block
              value={mode}
              options={modes.map((item) => ({ label: item === "jam" ? "Per jam" : "Per hari", value: item }))}
              onChange={(value) => {
                const next = value as DurationMode;
                const nextBounds = boundsOf(service, next);
                setMode(next);
                setDuration((prev) => Math.min(Math.max(prev, nextBounds.min), nextBounds.max));
              }}
            />
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Text className="mb-1 block text-sm">Tanggal pelaksanaan</Text>
                <DatePicker
                  className="w-full"
                  format="YYYY-MM-DD"
                  value={dayjs(date)}
                  onChange={(value) => setDate(value ? value.format("YYYY-MM-DD") : "")}
                />
              </div>
              <div>
                <Text className="mb-1 block text-sm">Jam mulai (WIB)</Text>
                <Select className="w-full" value={startTime} onChange={setStartTime} options={options.map((time) => ({ value: time, label: time }))} />
              </div>
              <div>
                <Text className="mb-1 block text-sm">Durasi ({mode})</Text>
                <InputNumber
                  className="w-full"
                  min={bounds.min}
                  max={bounds.max}
                  value={duration}
                  onChange={(value) => setDuration(Number(value ?? bounds.min))}
                  addonAfter={mode}
                />
              </div>
            </div>
            <Paragraph type="secondary" className="mt-3 mb-0!">
              Rentang durasi {bounds.min} - {bounds.max} {mode}. Kelipatan mulai 60 menit
              {service.operatingHoursStart && service.operatingHoursEnd ? `, jam operasional ${service.operatingHoursStart} - ${service.operatingHoursEnd} WIB` : ""}
              {service.leadTimeHours ? `, lead time ${service.leadTimeHours} jam` : ""}.
            </Paragraph>
            {service.requirementsChecklist.length > 0 ? (
              <>
                <div className="mb-3 mt-5 border-t border-slate-100 pt-4">
                  <Text className="text-sm font-semibold text-slate-700">Syarat Booking</Text>
                </div>
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                  {service.requirementsChecklist.map((item, index) => (
                    <li key={`${item}-${index}`}>
                      <Text><CheckCircleFilled className="mr-2 text-[var(--success)]" />{item}</Text>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {service.requirementsText ? <Paragraph className="mt-3 text-slate-600">{service.requirementsText}</Paragraph> : null}
          </DashboardSectionCard>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
          <DashboardSectionCard title="Ringkasan Booking" className="dashboard-summary-panel">
            {quoting ? <Skeleton active paragraph={{ rows: 5 }} /> : quoteError ? (
              <Alert type="error" showIcon message="Jadwal belum tersedia" description={quoteError} />
            ) : quote ? (
              <div className="flex w-full flex-col gap-2.5">
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="Jasa">{quote.name}</Descriptions.Item>
                  <Descriptions.Item label="Jadwal">{formatWib(quote.startsAt)}</Descriptions.Item>
                  <Descriptions.Item label="Selesai">{formatWib(quote.endsAt)}</Descriptions.Item>
                  <Descriptions.Item label="Durasi">{quote.duration} {quote.mode}</Descriptions.Item>
                  <Descriptions.Item label="Unit">{quote.unit.code} - {quote.unit.name}</Descriptions.Item>
                  <Descriptions.Item label="Tarif">{formatRupiah(quote.rate)}/{quote.mode}</Descriptions.Item>
                </Descriptions>
                <div className="my-1 border-t border-slate-100" />
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3"><Text>Total</Text><Text strong className="text-lg">{formatRupiah(quote.total)}</Text></div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3"><Text>Bayar sekarang ({quote.dpEnabled ? "DP" : "Lunas"})</Text><Text strong className="text-blue-600">{formatRupiah(quote.dpAmount || quote.total)}</Text></div>
                {quote.dpAmount > 0 ? <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3"><Text>Sisa tagihan</Text><Text>{formatRupiah(quote.remaining)}</Text></div> : null}
                <Alert
                  type="info"
                  showIcon
                  message="Hold slot 24 jam"
                  description="Setelah pesanan dibuat, unit dan jadwal ditahan selama 24 jam. Selesaikan pembayaran sebelum batas waktu."
                />
                <Button type="primary" size="large" block loading={submitting} disabled={quoting || !!quoteError} onClick={submit}>
                  Buat Pesanan & Lanjut Bayar
                </Button>
              </div>
            ) : <Text type="secondary">Pilih jadwal untuk melihat total, DP, dan unit yang tersedia.</Text>}
            <div className="mt-4 flex w-full flex-col gap-1.5">
              <Text type="secondary"><WalletOutlined /> Pembayaran via Midtrans Snap (QRIS/VA).</Text>
              <Text type="secondary"><CalendarOutlined /> Bukti PDF tersedia setelah pembayaran sukses.</Text>
              <Text type="secondary"><ClockCircleOutlined /> Batalkan atau biarkan kedaluwarsa untuk melepas hold.</Text>
            </div>
          </DashboardSectionCard>
          {service.dpEnabled ? <Tag color="gold" className="mt-3">DP {service.dpType === "percent" ? `${service.dpValue}%` : formatRupiah(service.dpValue)}</Tag> : <Tag color="blue" className="mt-3">Tanpa DP</Tag>}
        </div>
      </div>
    </div>
  );
}
