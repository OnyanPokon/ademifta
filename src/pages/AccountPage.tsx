import { Alert, App, Avatar, Button, Form, Input, Tag, Typography } from "antd";
import {
  KeyOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  SafetyCertificateOutlined,
  ShoppingCartOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { getErrorMessage } from "../api/client";
import {
  DashboardHero,
  DashboardInfoRow,
  DashboardSectionCard,
} from "../components/dashboard/ui";

const { Text } = Typography;

export function AccountPage() {
  const { user, updateName, changePassword } = useAuth();
  const { message } = App.useApp();
  const [nameForm] = Form.useForm();
  const [pwForm] = Form.useForm();

  if (!user) return null;

  const isPimpinan = user.role === "pimpinan";
  const roleLabel = user.role === "admin" ? "Admin Pengelola" : user.role === "pimpinan" ? "Pimpinan" : "Pembeli";
  const roleColor = user.role === "admin" ? "blue" : user.role === "pimpinan" ? "gold" : "green";

  async function onUpdateName(values: { fullName: string }) {
    try {
      await updateName(values.fullName);
      message.success("Nama berhasil diperbarui");
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal memperbarui nama"));
    }
  }

  async function onChangePassword(values: { oldPassword: string; newPassword: string }) {
    try {
      await changePassword(values.oldPassword, values.newPassword);
      pwForm.resetFields();
      message.success("Kata sandi berhasil diubah");
    } catch (error) {
      message.error(getErrorMessage(error, "Gagal mengubah kata sandi"));
    }
  }

  return (
    <div className="space-y-5">
      <DashboardHero
        eyebrow="Pengaturan Akun"
        title="Profil Saya"
        description="Kelola informasi pribadi, kata sandi, dan akses akun BUMDes Anda."
        icon={<UserOutlined />}
        meta={[<Tag key="role" color={roleColor}>{roleLabel}</Tag>, <Text key="phone">{user.phone}</Text>]}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-5">
          <DashboardSectionCard title="Identitas Akun">
            <div className="flex flex-col items-center text-center">
              <Avatar size={72} icon={<UserOutlined />} className="!bg-slate-800 !text-white !text-2xl" />
              <div className="mt-4 text-base font-semibold text-slate-900">{user.fullName}</div>
              <div className="mt-0.5 text-sm text-slate-500">{user.phone}</div>
              <Tag color={roleColor} className="!mt-3 !rounded-full !px-3">{roleLabel}{isPimpinan ? " · Read-only" : ""}</Tag>
            </div>
            <div className="mt-5">
              <DashboardInfoRow label="Nama lengkap" value={user.fullName} />
              <DashboardInfoRow label="Nomor HP/WA" value={user.phone} />
              <DashboardInfoRow label="Peran" value={roleLabel} />
            </div>
          </DashboardSectionCard>

          {user.role === "pembeli" ? (
            <DashboardSectionCard title="Akses Cepat">
              <div className="flex flex-col gap-2 text-sm">
                <Link to="/pesanan" className="rounded-lg px-3 py-2 text-blue-600 transition hover:bg-blue-50">Pesanan Saya</Link>
                <Link to="/akun/alamat" className="rounded-lg px-3 py-2 text-blue-600 transition hover:bg-blue-50">Daftar Alamat Pengantaran</Link>
                <Link to="/keranjang" className="rounded-lg px-3 py-2 text-blue-600 transition hover:bg-blue-50">Keranjang</Link>
                <Link to="/area-pembeli" className="rounded-lg px-3 py-2 text-blue-600 transition hover:bg-blue-50">Area Pembeli</Link>
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <ShoppingCartOutlined className="text-blue-600" />
                Belanja dan booking tersedia untuk akun pembeli.
              </div>
            </DashboardSectionCard>
          ) : null}
        </div>

        <div className="space-y-5">
          <DashboardSectionCard title="Informasi Pribadi" description="Perbarui nama yang ditampilkan pada akun Anda.">
            <Form form={nameForm} layout="vertical" initialValues={{ fullName: user.fullName }} onFinish={onUpdateName} disabled={isPimpinan} className="[&_.ant-form-item]:mb-4 [&_.ant-form-item-label]:pb-1">
              <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
                <Form.Item name="fullName" label="Nama lengkap" rules={[{ required: true, message: "Nama wajib diisi" }]}>
                  <Input prefix={<UserOutlined className="text-slate-400" />} placeholder="Nama lengkap" />
                </Form.Item>
                <Form.Item label="Nomor HP/WA">
                  <Input prefix={<PhoneOutlined className="text-slate-400" />} value={user.phone} disabled />
                </Form.Item>
              </div>
              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Text className="text-xs text-slate-400">Nomor HP/WA hanya dapat diubah oleh admin.</Text>
                {!isPimpinan ? <Button type="primary" htmlType="submit" className="w-full sm:w-auto">Simpan perubahan</Button> : null}
              </div>
            </Form>
          </DashboardSectionCard>

          <DashboardSectionCard title="Keamanan" description="Perbarui kata sandi untuk menjaga keamanan akun.">
            {isPimpinan ? (
              <Alert type="info" showIcon icon={<SafetyCertificateOutlined />} message="Akun pimpinan bersifat read-only. Perubahan dilakukan oleh admin." />
            ) : (
              <Form form={pwForm} layout="vertical" onFinish={onChangePassword} className="[&_.ant-form-item]:mb-4 [&_.ant-form-item-label]:pb-1">
                <Form.Item name="oldPassword" label="Kata sandi saat ini" rules={[{ required: true, message: "Wajib diisi" }]}>
                  <Input.Password prefix={<LockOutlined className="text-slate-400" />} placeholder="Masukkan kata sandi saat ini" />
                </Form.Item>
                <div className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
                  <Form.Item name="newPassword" label="Kata sandi baru" rules={[{ required: true, message: "Wajib diisi" }, { min: 6, message: "Minimal 6 karakter" }]}>
                    <Input.Password prefix={<KeyOutlined className="text-slate-400" />} placeholder="Minimal 6 karakter" />
                  </Form.Item>
                  <Form.Item name="confirmPassword" label="Konfirmasi kata sandi baru" dependencies={["newPassword"]} rules={[{ required: true, message: "Wajib diisi" }, ({ getFieldValue }) => ({ validator(_, value) { return !value || getFieldValue("newPassword") === value ? Promise.resolve() : Promise.reject(new Error("Konfirmasi tidak sama")); } })]}>
                    <Input.Password prefix={<KeyOutlined className="text-slate-400" />} placeholder="Ulangi kata sandi baru" />
                  </Form.Item>
                </div>
                <div className="flex justify-end"><Button type="primary" htmlType="submit">Perbarui kata sandi</Button></div>
              </Form>
            )}
          </DashboardSectionCard>

          <div className="flex gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-5 py-4">
            <MailOutlined className="mt-0.5 text-lg text-slate-400" />
            <div>
              <div className="text-sm font-medium text-slate-700">Butuh bantuan akses akun?</div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">Nomor HP/WA adalah identitas login dan hanya dapat diubah oleh admin BUMDes. Lupa kata sandi ditangani dengan reset manual oleh admin (offline); tidak tersedia reset mandiri/OTP/email.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
