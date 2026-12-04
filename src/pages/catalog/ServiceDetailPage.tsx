import { useEffect, useState } from "react";
import { Alert, Breadcrumb, Button, Card, Divider, Image, InputNumber, Rate, Segmented, Skeleton, Tag, Typography } from "antd";
import { ArrowLeftOutlined, CalendarOutlined, CheckCircleFilled, ClockCircleOutlined, EnvironmentOutlined, SafetyCertificateOutlined, ShopOutlined, WalletOutlined } from "@ant-design/icons";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getService, quoteService } from "../../api/serviceApi";
import { getProfile } from "../../api/siteApi";
import type { BumdesProfile } from "../../api/site";
import type { DurationMode, Service, ServiceQuote } from "../../api/service";
import { getErrorMessage } from "../../api/client";
import { formatRupiah } from "../../utils/format";
import { ReviewSection } from "../../components/reviews/ReviewSection";

const { Paragraph } = Typography;

function coverOf(service: Service) { return service.images.find((i) => i.isPrimary)?.imageUrl || service.images[0]?.imageUrl || null; }
function availableModes(service: Service): DurationMode[] { const m: DurationMode[] = []; if (service.hourlyEnabled) m.push("jam"); if (service.dailyEnabled) m.push("hari"); return m.length ? m : ["jam"]; }
function durationBounds(service: Service, mode: DurationMode) { return mode === "jam" ? { min: service.minHours ?? 1, max: service.maxHours ?? 999 } : { min: service.minDays ?? 1, max: service.maxDays ?? 365 }; }

export function ServiceDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [service, setService] = useState<Service | null>(null);
  const [profile, setProfile] = useState<BumdesProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<DurationMode>("jam");
  const [duration, setDuration] = useState(1);
  const [quote, setQuote] = useState<ServiceQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    setLoading(true); setError(null);
    getService(id)
      .then((data) => {
        if (!mounted) return;
        setService(data);
        const modes = availableModes(data);
        setMode(modes[0]);
        setDuration(durationBounds(data, modes[0]).min);
        setActiveImage(coverOf(data));
      })
      .catch((e) => { if (mounted) setError(getErrorMessage(e, "Gagal memuat detail jasa")); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [id]);

  useEffect(() => { getProfile().then(setProfile).catch(() => setProfile(null)); }, []);

  useEffect(() => {
    if (!service) return;
    const bounds = durationBounds(service, mode);
    setDuration((prev) => Math.min(Math.max(prev, bounds.min), bounds.max));
    setQuote(null); setQuoteError(null);
  }, [mode, service]);

  async function onQuote() {
    if (!service) return;
    setQuoting(true); setQuoteError(null);
    try { setQuote(await quoteService(service.id, mode, duration)); }
    catch (e) { setQuoteError(getErrorMessage(e, "Gagal menghitung penawaran")); }
    finally { setQuoting(false); }
  }

  if (loading) return (
    <div className="bg-slate-50/50 pb-16"><div className="app-container py-8"><div className="grid gap-6 lg:grid-cols-12"><div className="lg:col-span-7"><Skeleton.Image active className="!h-[420px] !w-full" /><Skeleton active paragraph={{ rows: 4 }} className="mt-6" /></div><div className="lg:col-span-5"><Skeleton active paragraph={{ rows: 10 }} /></div></div></div></div>
  );
  if (error || !service) return <div className="app-container py-8"><Alert type="error" showIcon message={error || "Jasa tidak ditemukan"} action={<Button onClick={() => nav("/jasa")}>Kembali</Button>} /></div>;

  const modes = availableModes(service);
  const bounds = durationBounds(service, mode);
  const images = service.images;
  const mainImage = activeImage || coverOf(service);
  const available = service.status === "active" && service.available;

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      <div className="app-container py-6 sm:py-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Breadcrumb className="text-sm" items={[
            { title: <a onClick={() => nav("/")} className="text-slate-500 hover:!text-[var(--ant-color-primary)]">Beranda</a> },
            { title: <a onClick={() => nav("/jasa")} className="text-slate-500 hover:!text-[var(--ant-color-primary)]">Jasa</a> },
            { title: <span className="text-slate-800">{service.name}</span> },
          ]} />
          <Button icon={<ArrowLeftOutlined />} onClick={() => nav("/jasa")} className="w-fit">Kembali ke katalog</Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <Card className="!rounded-xl !border-slate-200/80 shadow-sm" styles={{ body: { padding: 20 } }}>
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                {mainImage ? (
                  <Image.PreviewGroup items={images.map((i) => i.imageUrl)}>
                    <Image src={mainImage} alt={service.name} width="100%" style={{ width: "100%", height: "auto", aspectRatio: "4 / 3", objectFit: "contain", background: "#fff", display: "block" }} />
                  </Image.PreviewGroup>
                ) : (
                  <div className="flex h-[260px] flex-col items-center justify-center gap-3 bg-slate-50 text-slate-300 sm:h-[420px]"><ShopOutlined style={{ fontSize: 64 }} /><span className="text-sm text-slate-400">Gambar jasa belum tersedia</span></div>
                )}
              </div>
              {images.length > 1 && (
                <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                  {images.map((img) => {
                    const active = mainImage === img.imageUrl;
                    return (
                      <Button key={img.id} type="default" onClick={() => setActiveImage(img.imageUrl)} className={`!h-16 !w-16 !min-w-16 !overflow-hidden !rounded-lg !p-0 sm:!h-20 sm:!w-20 sm:!min-w-20 ${active ? "!border-[var(--ant-color-primary)] !shadow-[0_0_0_1px_var(--ant-color-primary)]" : "!border-slate-200 hover:!border-slate-300"}`} aria-label={`Pilih gambar ${service.name}`}>
                        <img src={img.imageUrl} alt={service.name} className="h-full w-full object-cover" loading="lazy" onError={(e) => { e.currentTarget.style.opacity = "0.35"; }} />
                      </Button>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="!mt-6 !rounded-xl !border-slate-200/80 shadow-sm" styles={{ header: { padding: "18px 24px", minHeight: "auto" }, body: { padding: 24 } }} title={<span className="text-[15px] font-semibold text-slate-900">Deskripsi Jasa</span>}>
              {service.description ? <Paragraph className="!mb-0 whitespace-pre-wrap text-[15px] leading-7 text-slate-600">{service.description}</Paragraph> : <div className="rounded-lg bg-slate-50 px-4 py-5 text-sm text-slate-500">Belum ada deskripsi untuk jasa ini.</div>}
            </Card>

            <Card className="!mt-6 !rounded-xl !border-slate-200/80 shadow-sm" styles={{ header: { padding: "18px 24px", minHeight: "auto" }, body: { padding: 24 } }} title={<span className="text-[15px] font-semibold text-slate-900">Syarat & Ketentuan</span>}>
              {service.requirementsChecklist.length > 0 ? (
                <div className="space-y-3">
                  {service.requirementsChecklist.map((item, i) => (
                    <div key={`${item}-${i}`} className="flex items-start gap-3"><CheckCircleFilled className="mt-0.5 text-[var(--success)]" /><span className="text-sm leading-relaxed text-slate-700">{item}</span></div>
                  ))}
                </div>
              ) : <div className="text-sm text-slate-500">Belum ada checklist syarat khusus.</div>}
              {service.requirementsText ? <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-600 whitespace-pre-wrap">{service.requirementsText}</div> : null}
            </Card>

            <Card className="!mt-6 !rounded-xl !border-slate-200/80 shadow-sm" styles={{ header: { padding: "18px 24px", minHeight: "auto" }, body: { padding: 24 } }} title={<span className="text-[15px] font-semibold text-slate-900">Ketersediaan Unit</span>}>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {service.units.map((unit) => (
                  <div key={unit.id} className={`rounded-lg border p-3.5 ${unit.isActive ? "border-[#C8E6C9] bg-[var(--success-soft)]" : "border-slate-200 bg-slate-50"}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div><div className="text-sm font-semibold text-slate-900">{unit.name}</div><div className="text-xs text-slate-500">{unit.code}</div></div>
                      <Tag className={`detail-tag ${unit.isActive ? "detail-tag--success" : "detail-tag--neutral"}`}>{unit.isActive ? "Aktif" : "Nonaktif"}</Tag>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="!mt-6 !rounded-xl !border-slate-200/80 shadow-sm" styles={{ header: { padding: "18px 24px", minHeight: "auto" }, body: { padding: 24 } }} title={<span className="text-[15px] font-semibold text-slate-900">Ulasan Pembeli</span>}>
              <ReviewSection targetKind="SERVICE" targetId={service.id} />
            </Card>
          </div>

          <div className="lg:col-span-5">
            <div className="dashboard-summary-panel public-summary-panel space-y-5">
              <Card className="!rounded-xl !border-slate-200/80 shadow-sm" styles={{ body: { padding: 24 } }}>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag className="detail-tag detail-tag--neutral">{service.categoryName}</Tag>
                  {service.isFeatured ? <Tag className="detail-tag detail-tag--gold">Unggulan</Tag> : null}
                  <Tag className={`detail-tag ${available ? "detail-tag--success" : "detail-tag--danger"}`}>{available ? "Tersedia" : "Tidak tersedia"}</Tag>
                </div>

                <h1 className="mt-4 mb-3 text-[24px] font-bold leading-[1.25] tracking-tight text-slate-900 sm:text-[30px]">{service.name}</h1>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Rate disabled allowHalf value={service.ratingAverage ?? 0} className="!text-base" />
                  <span className="font-medium text-slate-700">{service.ratingAverage ? Number(service.ratingAverage).toFixed(1) : "0.0"}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500">{service.ratingCount > 0 ? `${service.ratingCount} ulasan` : "Belum ada ulasan"}</span>
                </div>

                <Divider className="!my-5" />

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-4">
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Tarif mulai dari</div>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="text-[26px] font-bold leading-none tracking-tight text-slate-900 sm:text-[32px]">{formatRupiah(service.effectivePriceMin)}</span>
                    {service.effectivePriceMax !== service.effectivePriceMin ? <span className="text-sm text-slate-500">- {formatRupiah(service.effectivePriceMax)}</span> : null}
                    <span className="text-sm font-medium text-slate-500">/ {modes.join(" / ")}</span>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  {[
                    { label: "Unit tersedia", value: `${service.unitCount} unit` },
                    { label: "Skema DP", value: service.dpEnabled ? (service.dpType === "percent" ? `${service.dpValue}%` : formatRupiah(service.dpValue ?? 0)) : "Tanpa DP" },
                    { label: "Lead time", value: service.leadTimeHours ? `${service.leadTimeHours} jam` : "-" },
                    { label: "Jam operasional", value: service.operatingHoursStart && service.operatingHoursEnd ? `${service.operatingHoursStart} - ${service.operatingHoursEnd}` : "-" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg border border-slate-200 bg-white p-3.5">
                      <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{item.label}</div>
                      <div className="mt-1.5 text-sm font-semibold text-slate-900">{item.value}</div>
                    </div>
                  ))}
                </div>

                <Divider className="!my-5" />

                <div>
                  <div className="mb-3 text-sm font-semibold text-slate-900">Hitung estimasi biaya</div>
                  <div className="space-y-3">
                    <div>
                      <div className="mb-1.5 text-xs font-medium text-slate-500">Mode durasi</div>
                      <Segmented block value={mode} options={modes.map((m) => ({ label: m === "jam" ? "Per jam" : "Per hari", value: m }))} onChange={(v) => setMode(v as DurationMode)} />
                    </div>
                    <div>
                      <div className="mb-1.5 text-xs font-medium text-slate-500">Durasi ({mode})</div>
                      <InputNumber min={bounds.min} max={bounds.max} value={duration} onChange={(v) => setDuration(Number(v ?? bounds.min))} className="!w-full" addonAfter={mode} />
                      <div className="mt-1.5 text-xs text-slate-400">Rentang: {bounds.min} - {bounds.max} {mode}</div>
                    </div>
                    <Button block onClick={onQuote} loading={quoting} icon={<WalletOutlined />} className="!h-10">Hitung Total & DP</Button>
                    {quoteError ? <Alert type="error" showIcon message={quoteError} /> : null}
                    {quote && (
                      <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
                        <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Total</span><span className="text-base font-bold text-slate-900">{formatRupiah(quote.total)}</span></div>
                        <div className="mt-2 flex items-center justify-between text-sm"><span className="text-slate-600">DP</span><span className="font-semibold text-[var(--ant-color-primary)]">{formatRupiah(quote.dpAmount)}</span></div>
                        <div className="mt-2 flex items-center justify-between text-sm"><span className="text-slate-600">Sisa</span><span className="font-semibold text-slate-900">{formatRupiah(quote.remaining)}</span></div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6">
                  <Link to={`/jasa/${service.id}/booking`}>
                    <Button type="primary" size="large" block icon={<CalendarOutlined />} className="!h-12 !rounded-lg !text-[15px] !font-semibold">Pilih Jadwal & Booking</Button>
                  </Link>
                  <p className="mt-3 mb-0 text-center text-xs leading-relaxed text-slate-500">Sistem mengecek unit real-time dan menahan slot selama 24 jam setelah pesanan dibuat.</p>
                </div>
              </Card>

              <Card className="!rounded-xl !border-slate-200/80 shadow-sm" styles={{ body: { padding: 20 } }}>
                <div className="space-y-4">
                  <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[var(--ant-color-primary)]"><EnvironmentOutlined /></span><div><div className="text-sm font-semibold text-slate-900">Lokasi penyerahan</div><div className="mt-0.5 text-sm leading-relaxed text-slate-500">{profile?.address || "Alamat kantor BUMDes belum diatur"}</div></div></div>
                  <div className="h-px bg-slate-100" />
                  <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[var(--ant-color-primary)]"><ClockCircleOutlined /></span><div><div className="text-sm font-semibold text-slate-900">Jam layanan
</div><div className="mt-0.5 text-sm leading-relaxed text-slate-500">{profile?.pickupHours || "Belum diatur"}</div></div></div>
                  <div className="h-px bg-slate-100" />
                  <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[var(--ant-color-primary)]"><SafetyCertificateOutlined /></span><div><div className="text-sm font-semibold text-slate-900">Pembayaran aman</div><div className="mt-0.5 text-sm leading-relaxed text-slate-500">Diproses melalui Midtrans. Nota PDF tersedia setelah pembayaran sukses.</div></div></div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
