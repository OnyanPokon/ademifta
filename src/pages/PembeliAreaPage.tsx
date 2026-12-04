import { Alert, Button, Tag, Typography } from "antd";
import {
  CheckCircleFilled,
  FilePdfOutlined,
  HistoryOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  StarFilled,
  ToolOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import {
  DashboardHero,
  DashboardQuickAction,
  DashboardSectionCard,
} from "../components/dashboard/ui";

const { Text } = Typography;

export function PembeliAreaPage() {
  const { user } = useAuth();
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "Pembeli";

  return (
    <div className="space-y-5">
      <DashboardHero
        eyebrow="Area Pembeli"
        title={`Halo, ${firstName}`}
        description="Belanja produk desa, pesan jasa BUMDes, dan pantau seluruh pesanan Anda dari satu tempat. Pembayaran online, nota PDF tersedia setelah lunas."
        icon={<ShoppingOutlined />}
        meta={[<Text key="verified">Resmi BUMDes</Text>, <Text key="secure">Pembayaran aman</Text>, <Text key="delivery">Produk diantar ke alamat</Text>]}
        actions={[
          <Link key="products" to="/katalog"><Button type="primary">Belanja Produk</Button></Link>,
          <Link key="services" to="/jasa"><Button>Lihat Jasa</Button></Link>,
        ]}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardQuickAction
          to="/katalog"
          icon={<ShoppingOutlined />}
          title="Jelajahi Produk"
          description="Hasil tani, kerajinan, dan produk lokal pilihan BUMDes."
        />
        <DashboardQuickAction
          to="/jasa"
          icon={<ToolOutlined />}
          title="Sewa Jasa & Unit"
          description="Pilih jadwal, durasi, dan unit yang tersedia secara langsung."
          tone="gold"
        />
        <DashboardQuickAction
          to="/keranjang"
          icon={<ShoppingCartOutlined />}
          title="Keranjang Saya"
          description="Periksa item sebelum checkout dan lanjut ke pembayaran."
          tone="green"
        />
        <DashboardQuickAction
          to="/pesanan"
          icon={<HistoryOutlined />}
          title="Lacak Pesanan"
          description="Cek status terkini, riwayat proses, dan bukti pembayaran."
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <DashboardSectionCard title="Alur Belanja" className="lg:col-span-2">
          <ol className="dashboard-step-list">
            <li className="dashboard-step-item">
              <span className="dashboard-step-number">1</span>
              <span className="dashboard-step-copy">
                <strong>Pilih produk atau jasa</strong>
                <span>Bandingkan harga, stok, dan ketersediaan unit sebelum memesan.</span>
              </span>
            </li>
            <li className="dashboard-step-item">
              <span className="dashboard-step-number">2</span>
              <span className="dashboard-step-copy">
                <strong>Buat pesanan dan bayar online</strong>
                <span>Pesanan ditahan selama 24 jam. Bayar via QRIS atau virtual account.</span>
              </span>
            </li>
            <li className="dashboard-step-item">
              <span className="dashboard-step-number">3</span>
              <span className="dashboard-step-copy">
                <strong>Terima pesanan atau penyerahan jasa</strong>
                <span>Produk diantar ke alamat Anda; jasa dilaksanakan di kantor BUMDes sesuai jadwal.</span>
              </span>
            </li>
          </ol>
        </DashboardSectionCard>

        <div className="space-y-5">
          <Alert
            type="success"
            showIcon
            icon={<CheckCircleFilled />}
            message="Akun pembeli aktif"
            description="Anda dapat checkout produk, booking jasa, mengunduh bukti PDF, dan memberi ulasan setelah pesanan selesai."
          />
          <DashboardSectionCard title="Layanan Tersedia">
            <ul className="m-0 flex list-none flex-col gap-3 p-0 text-sm">
              <li className="flex items-center gap-3">
                <FilePdfOutlined className="text-blue-600" />
                <Text>Bukti pembayaran PDF</Text>
              </li>
              <li className="flex items-center gap-3">
                <StarFilled className="text-amber-500" />
                <Text>Ulasan per item pesanan</Text>
              </li>
              <li className="flex items-center gap-3">
                <HistoryOutlined className="text-[var(--success)]" />
                <Text>Riwayat status dan progres</Text>
              </li>
            </ul>
            <div className="mt-4 border-t border-slate-100 pt-4">
              <Tag color="blue">Pembeli</Tag>
              <Text type="secondary" className="ml-2 text-xs">Akses penuh alur pembelian</Text>
            </div>
          </DashboardSectionCard>
        </div>
      </div>
    </div>
  );
}
