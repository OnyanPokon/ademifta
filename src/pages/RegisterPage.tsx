import { useState } from "react";
import { App, Button, Form, Input } from "antd";
import { LockOutlined, MailOutlined, MobileOutlined, UserAddOutlined, UserOutlined } from "@ant-design/icons";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { getErrorMessage } from "../api/client";
import { getRedirectParam, resolvePostAuthPath } from "../utils/redirect";
import { AuthShell } from "../components/auth/AuthShell";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const redirect = getRedirectParam(location.search);

  async function onFinish(values: { fullName: string; email: string; phone: string; password: string }) {
    setSubmitting(true);
    try {
      const registered = await register({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password,
      });
      message.success("Pendaftaran berhasil. Akun langsung aktif.");
      navigate(resolvePostAuthPath(redirect, registered.role), { replace: true });
    } catch (err) {
      message.error(getErrorMessage(err, "Pendaftaran gagal"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      visualTitle={<>Belanja Lokal, <span>Dampak Nyata.</span></>}
      visualDescription="Buat akun pembeli untuk memesan produk desa, menjadwalkan jasa, dan memantau pesanan dalam satu tempat."
      illustration={<img src="/illustration/register.png" alt="" />}
      formTitle="Buat Akun"
      formDescription="Daftar sebagai pembeli. Akun langsung aktif tanpa verifikasi email."
      footer={<div className="auth-footer">Sudah punya akun? <Link to={redirect ? `/masuk?redirect=${encodeURIComponent(redirect)}` : "/masuk"}>Masuk</Link></div>}
    >
      <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
        <Form.Item label="Nama Lengkap" name="fullName" rules={[{ required: true, message: "Nama lengkap wajib diisi" }]}>
          <Input prefix={<UserOutlined style={{ color: "#8C8C8C" }} />} placeholder="Nama lengkap" autoComplete="name" />
        </Form.Item>
        <Form.Item label="Email" name="email" rules={[{ required: true, message: "Email wajib diisi" }, { type: "email", message: "Email tidak valid" }]}>
          <Input prefix={<MailOutlined style={{ color: "#8C8C8C" }} />} placeholder="nama@email.com" autoComplete="email" />
        </Form.Item>
        <Form.Item label="Nomor HP/WA" name="phone" rules={[{ required: true, message: "Nomor HP/WA wajib diisi" }, { min: 6, message: "Nomor HP/WA tidak valid" }]}>
          <Input prefix={<MobileOutlined style={{ color: "#8C8C8C" }} />} placeholder="081234567890" autoComplete="tel" />
        </Form.Item>
        <Form.Item label="Kata Sandi" name="password" extra="Minimal 6 karakter." rules={[{ required: true, message: "Kata sandi wajib diisi" }, { min: 6, message: "Kata sandi minimal 6 karakter" }]}>
          <Input.Password prefix={<LockOutlined style={{ color: "#8C8C8C" }} />} placeholder="Minimal 6 karakter" autoComplete="new-password" />
        </Form.Item>
        <Button className="auth-submit" type="primary" htmlType="submit" block size="large" icon={<UserAddOutlined />} loading={submitting} disabled={submitting}>Buat Akun</Button>
      </Form>
    </AuthShell>
  );
}
