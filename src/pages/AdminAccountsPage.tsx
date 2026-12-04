import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  App,
  Button,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import type { TableProps } from "antd";
import {
  EditOutlined,
  HistoryOutlined,
  KeyOutlined,
  LockOutlined,
  PlusOutlined,
  StopOutlined,
  UnlockOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import {
  createInternalAccount,
  getBuyerOrders,
  getManagedUsers,
  resetAccountPassword,
  setAccountActive,
  updateAccountPhone,
} from "../api/accounts";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../contexts/AuthContext";
import type { Order } from "../api/cartOrders";
import type { ManagedUser } from "../api/types";
import { CatalogManagementShell } from "../components/catalog/admin/CatalogManagementShell";
import { DashboardFilterBar } from "../components/dashboard/DashboardFilterBar";
import { DashboardTableCard } from "../components/dashboard/DashboardTableCard";
import { formatDateTime, formatRupiah } from "../utils/format";
import { statusLabel } from "../components/orders/orderStatus";

const { Text, Paragraph } = Typography;

type TabKey = "internal" | "pembeli";

export function AdminAccountsPage() {
  const { message } = App.useApp();
  const { user: actor } = useAuth();
  const [tab, setTab] = useState<TabKey>("internal");
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null);
  const [resetting, setResetting] = useState(false);
  const [phoneTarget, setPhoneTarget] = useState<ManagedUser | null>(null);
  const [updatingPhone, setUpdatingPhone] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<ManagedUser | null>(null);
  const [historyOrders, setHistoryOrders] = useState<Order[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [createForm] = Form.useForm();
  const [resetForm] = Form.useForm();
  const [phoneForm] = Form.useForm();

  const reload = useCallback(() => setReloadToken((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getManagedUsers(tab, search.trim() || undefined)
      .then((data) => {
        if (!active) return;
        setUsers(data);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Gagal memuat daftar akun"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, search, reloadToken]);

  async function onToggleActive(user: ManagedUser, isActive: boolean) {
    try {
      await setAccountActive(user.id, isActive);
      message.success(isActive ? "Akun berhasil diaktifkan" : "Akun berhasil dinonaktifkan");
      reload();
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal mengubah status akun"));
    }
  }

  async function onCreate(values: {
    fullName: string;
    phone: string;
    password: string;
    role: "admin" | "pimpinan";
  }) {
    setCreating(true);
    try {
      await createInternalAccount(values);
      message.success("Akun internal berhasil dibuat");
      setCreateOpen(false);
      createForm.resetFields();
      reload();
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal membuat akun"));
    } finally {
      setCreating(false);
    }
  }

  async function onResetPassword(values: { newPassword: string }) {
    if (!resetTarget) return;
    setResetting(true);
    try {
      await resetAccountPassword(resetTarget.id, values.newPassword);
      message.success("Kata sandi berhasil direset. Sampaikan kata sandi baru secara offline.");
      setResetTarget(null);
      resetForm.resetFields();
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal mereset kata sandi"));
    } finally {
      setResetting(false);
    }
  }

  async function onUpdatePhone(values: { phone: string }) {
    if (!phoneTarget) return;
    setUpdatingPhone(true);
    try {
      await updateAccountPhone(phoneTarget.id, values.phone);
      message.success("Nomor HP/WA pembeli berhasil diubah");
      setPhoneTarget(null);
      phoneForm.resetFields();
      reload();
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal mengubah Nomor HP/WA"));
    } finally {
      setUpdatingPhone(false);
    }
  }

  async function openHistory(user: ManagedUser) {
    setHistoryTarget(user);
    setHistoryLoading(true);
    setHistoryOrders([]);
    try {
      setHistoryOrders(await getBuyerOrders(user.id));
    } catch (err) {
      message.error(getErrorMessage(err, "Gagal memuat riwayat pesanan pembeli"));
    } finally {
      setHistoryLoading(false);
    }
  }

  const stats = useMemo(() => ({
    total: users.length,
    active: users.filter((u) => u.isActive).length,
    inactive: users.filter((u) => !u.isActive).length,
  }), [users]);

  const columns: TableProps<ManagedUser>["columns"] = [
    {
      title: "Nama",
      dataIndex: "fullName",
      render: (value: string, user) => (
        <div className="min-w-0">
          <div className="truncate font-semibold text-slate-900">{value}</div>
          <Text className="block text-xs text-slate-500">
            {user.role === "pembeli" ? `${user.orderCount} pesanan` : `Dibuat ${formatDateTime(user.createdAt)}`}
          </Text>
        </div>
      ),
    },
    { title: "No HP/WA", dataIndex: "phone", width: 160 },
    {
      title: "Peran",
      dataIndex: "role",
      width: 120,
      render: (role: ManagedUser["role"]) => (
        <Tag color={role === "admin" ? "blue" : role === "pimpinan" ? "purple" : "default"}>
          {role === "admin" ? "Admin" : role === "pimpinan" ? "Pimpinan" : "Pembeli"}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      width: 110,
      render: (isActive: boolean) => <Tag color={isActive ? "green" : "red"}>{isActive ? "Aktif" : "Nonaktif"}</Tag>,
    },
    {
      title: "Aksi",
      key: "aksi",
      width: 180,
      fixed: "right",
      render: (_, user) => (
        <Space size={4}>
          {user.id !== actor?.id ? (
            <Popconfirm
              title={user.isActive ? "Nonaktifkan akun ini?" : "Aktifkan kembali akun ini?"}
              description="Perubahan langsung berlaku pada kemampuan login akun."
              okText="Ya"
              cancelText="Batal"
              onConfirm={() => void onToggleActive(user, !user.isActive)}
            >
              <Tooltip title={user.isActive ? "Nonaktifkan" : "Aktifkan"}>
                <Button size="small" type="text" danger={user.isActive} icon={user.isActive ? <StopOutlined /> : <UnlockOutlined />} aria-label={user.isActive ? "Nonaktifkan akun" : "Aktifkan akun"} />
              </Tooltip>
            </Popconfirm>
          ) : null}
          {user.role === "pembeli" ? (
            <Tooltip title="Ubah No HP">
              <Button size="small" type="text" icon={<EditOutlined />} onClick={() => { phoneForm.resetFields(); phoneForm.setFieldsValue({ phone: user.phone }); setPhoneTarget(user); }} aria-label="Ubah No HP" />
            </Tooltip>
          ) : null}
          {user.id !== actor?.id ? (
            <Tooltip title="Reset sandi">
              <Button size="small" type="text" icon={<KeyOutlined />} onClick={() => { resetForm.resetFields(); setResetTarget(user); }} aria-label="Reset sandi" />
            </Tooltip>
          ) : null}
          {user.role === "pembeli" ? (
            <Tooltip title="Riwayat pesanan">
              <Button size="small" type="text" icon={<HistoryOutlined />} onClick={() => void openHistory(user)} aria-label="Riwayat pesanan" />
            </Tooltip>
          ) : null}
        </Space>
      ),
    },
  ];

  const historyColumns: TableProps<Order>["columns"] = [
    {
      title: "Invoice",
      dataIndex: "invoiceNumber",
      render: (value: string, order) => <Link to={`/admin/pesanan/${order.id}`}>{value}</Link>,
    },
    { title: "Status", dataIndex: "statusLabel", render: (value: string, order) => value || statusLabel(order.status) },
    { title: "Total", dataIndex: "total", align: "right", render: (value: number) => formatRupiah(value) },
    {
      title: "Tanggal",
      dataIndex: "createdAt",
      render: (value: string) => (value ? formatDateTime(value) : "-"),
    },
  ];

  return (
    <CatalogManagementShell
      title="Manajemen Akun"
      description="Kelola akun internal dan pembeli. Perubahan status, nomor HP, dan reset sandi langsung berlaku."
      action={
        tab === "internal" ? (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { createForm.resetFields(); setCreateOpen(true); }}>
            Tambah akun internal
          </Button>
        ) : null
      }
      stats={[
        { label: tab === "internal" ? "Total akun" : "Total pembeli", value: stats.total, hint: "sesuai filter" },
        { label: "Aktif", value: stats.active, hint: "dapat login" },
        { label: "Nonaktif", value: stats.inactive, hint: "akses diblokir" },
      ]}
    >
      {error ? <Alert type="error" showIcon message={error} className="mb-4" /> : null}

      <Tabs
        activeKey={tab}
        onChange={(key) => { setTab(key as TabKey); setSearch(""); }}
        items={[
          {
            key: "internal",
            label: "Admin & Pimpinan",
            children: (
              <DashboardTableCard
                title="Daftar akun internal"
                toolbar={
                  <DashboardFilterBar
                    search={search}
                    searchPlaceholder="Cari nama/no. HP"
                    onSearchChange={setSearch}
                    resultLabel={`Menampilkan ${users.length} akun`}
                  />
                }
                tableProps={{
                  rowKey: "id",
                  loading,
                  dataSource: users,
                  columns,
                  pagination: { pageSize: 10, showSizeChanger: false, showTotal: (t, r) => `${r[0]}-${r[1]} dari ${t}` },
                  scroll: { x: 900 },
                  locale: { emptyText: "Belum ada akun internal" },
                }}
              />
            ),
          },
          {
            key: "pembeli",
            label: "Pembeli",
            children: (
              <DashboardTableCard
                title="Daftar pembeli"
                toolbar={
                  <DashboardFilterBar
                    search={search}
                    searchPlaceholder="Cari nama/no. HP pembeli"
                    onSearchChange={setSearch}
                    resultLabel={`Menampilkan ${users.length} pembeli`}
                  />
                }
                tableProps={{
                  rowKey: "id",
                  loading,
                  dataSource: users,
                  columns,
                  pagination: { pageSize: 10, showSizeChanger: false, showTotal: (t, r) => `${r[0]}-${r[1]} dari ${t}` },
                  scroll: { x: 900 },
                  locale: { emptyText: "Belum ada akun pembeli" },
                }}
              />
            ),
          },
        ]}
      />

      <Modal
        title="Tambah Akun Internal"
        open={createOpen}
        okText="Buat Akun"
        cancelText="Batal"
        confirmLoading={creating}
        onCancel={() => setCreateOpen(false)}
        onOk={() => void createForm.submit()}
      >
        <Form form={createForm} layout="vertical" onFinish={(values) => void onCreate(values)}>
          <Form.Item name="fullName" label="Nama lengkap" rules={[{ required: true, message: "Nama wajib diisi" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="No HP/WA" rules={[{ required: true, message: "No HP/WA wajib diisi" }, { min: 6, message: "Nomor HP/WA tidak valid" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label="Kata sandi" rules={[{ required: true, message: "Kata sandi wajib diisi" }, { min: 6, message: "Minimal 6 karakter" }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item name="role" label="Peran" rules={[{ required: true, message: "Pilih peran" }]}>
            <Select
              placeholder="Pilih peran"
              options={[
                { value: "admin", label: "Admin" },
                { value: "pimpinan", label: "Pimpinan (read-only)" },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Reset Kata Sandi"
        open={resetTarget !== null}
        okText="Reset Kata Sandi"
        cancelText="Batal"
        confirmLoading={resetting}
        onCancel={() => setResetTarget(null)}
        onOk={() => void resetForm.submit()}
      >
        <Paragraph type="secondary">
          Kata sandi akun <Text strong>{resetTarget?.fullName}</Text> ({resetTarget?.phone}) akan diganti. Sampaikan kata sandi baru secara offline; sesi lama akun akan berakhir.
        </Paragraph>
        <Form form={resetForm} layout="vertical" onFinish={(values) => void onResetPassword(values)}>
          <Form.Item name="newPassword" label="Kata sandi baru" rules={[{ required: true, message: "Kata sandi wajib diisi" }, { min: 6, message: "Minimal 6 karakter" }]}>
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Ubah Nomor HP/WA Pembeli"
        open={phoneTarget !== null}
        okText="Simpan Perubahan"
        cancelText="Batal"
        confirmLoading={updatingPhone}
        onCancel={() => setPhoneTarget(null)}
        onOk={() => void phoneForm.submit()}
      >
        <Alert
          type="info"
          showIcon
          className="mb-4"
          message="Nomor HP/WA adalah identitas login"
          description="Nomor baru harus unik. Pembeli tidak dapat mengubahnya sendiri; setelah diubah, pembeli login menggunakan nomor baru."
        />
        <Form form={phoneForm} layout="vertical" onFinish={(values) => void onUpdatePhone(values)}>
          <Form.Item name="phone" label="No HP/WA baru" rules={[{ required: true, message: "No HP/WA wajib diisi" }, { min: 6, message: "Nomor HP/WA tidak valid" }]}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={historyTarget ? `Riwayat Pesanan — ${historyTarget.fullName}` : "Riwayat Pesanan"}
        open={historyTarget !== null}
        footer={null}
        width={840}
        onCancel={() => setHistoryTarget(null)}
      >
        <div className="mb-3">
          <Link to={`/admin/pesanan?buyerId=${historyTarget?.id ?? ""}`}>Lihat di daftar pesanan</Link>
        </div>
        <Table
          rowKey="id"
          loading={historyLoading}
          dataSource={historyOrders}
          columns={historyColumns}
          pagination={{ pageSize: 8, showSizeChanger: false }}
          size="small"
          locale={{ emptyText: "Belum ada pesanan untuk pembeli ini" }}
        />
      </Modal>
    </CatalogManagementShell>
  );
}
