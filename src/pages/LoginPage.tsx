import { useState } from "react";
import { Alert, App, Button, Form, Input } from "antd";
import { LockOutlined, LoginOutlined, UserOutlined } from "@ant-design/icons";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { getErrorMessage } from "../api/client";
import { getRedirectParam, resolvePostAuthPath } from "../utils/redirect";
import { AuthShell } from "../components/auth/AuthShell";

export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const redirect = getRedirectParam(location.search);

  if (user) return <Navigate to={resolvePostAuthPath(redirect, user.role)} replace />;

  async function onFinish(values: { identifier: string; password: string }) {
    setSubmitting(true);
    try {
      const loggedIn = await login(values.identifier.trim(), values.password);
      message.success("Berhasil masuk");
      navigate(resolvePostAuthPath(redirect, loggedIn.role), { replace: true });
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal masuk"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      visualTitle={<>Selamat Datang <span>Kembali.</span></>}
      visualDescription="Masuk untuk melanjutkan belanja produk desa, memantau pesanan, dan mengelola layanan BUMDes Anda dengan aman."
      illustration={<img src="/illustration/login.png" alt="" />}
      formTitle="Masuk"
      formDescription="Gunakan email atau nomor HP/WA yang terdaftar."
      footer={
        <div className="auth-footer">
          Belum punya akun? <Link to={redirect ? `/daftar?redirect=${encodeURIComponent(redirect)}` : "/daftar"}>Daftar sekarang</Link>
          <div style={{ marginTop: 12, fontSize: 13, color: "#8C8C8C" }}>Lupa kata sandi? Hubungi admin BUMDes untuk reset offline.</div>
        </div>
      }
    >
      {redirect ? <Alert type="info" showIcon message="Silakan masuk untuk melanjutkan ke halaman tujuan." style={{ marginBottom: 20, borderRadius: 8 }} /> : null}
      <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
        <Form.Item label="Email atau Nomor HP/WA" name="identifier" rules={[{ required: true, message: "Email atau nomor HP/WA wajib diisi" }]}>
          <Input prefix={<UserOutlined style={{ color: "#8C8C8C" }} />} placeholder="nama@email.com atau 0812..." autoComplete="username" />
        </Form.Item>
        <Form.Item label="Kata Sandi" name="password" rules={[{ required: true, message: "Kata sandi wajib diisi" }]}>
          <Input.Password prefix={<LockOutlined style={{ color: "#8C8C8C" }} />} placeholder="Masukkan kata sandi" autoComplete="current-password" />
        </Form.Item>
        <Button className="auth-submit" type="primary" htmlType="submit" block size="large" icon={<LoginOutlined />} loading={submitting} disabled={submitting}>Masuk</Button>
      </Form>
      <div className="auth-divider">Login sosial segera hadir</div>
      <div className="social-btns">
        <button type="button" className="social-btn" disabled title="Segera hadir">
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC5" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          Google
        </button>
        <button type="button" className="social-btn" disabled title="Segera hadir">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>
          Facebook
        </button>
      </div>
    </AuthShell>
  );
}
