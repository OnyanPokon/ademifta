import { Routes, Route, Navigate } from "react-router-dom";
import { PublicLayout } from "./layouts/PublicLayout";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { AccountPage } from "./pages/AccountPage";
import { AddressBookPage } from "./pages/AddressBookPage";
import { AdminPage } from "./pages/AdminPage";
import { LaporanPage } from "./pages/LaporanPage";
import { PembeliAreaPage } from "./pages/PembeliAreaPage";
import { CartPage } from "./pages/CartPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { OrdersPage } from "./pages/OrdersPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { AdminOrdersPage } from "./pages/AdminOrdersPage";
import { AdminOrderDetailPage } from "./pages/AdminOrderDetailPage";
import { AdminReviewsPage } from "./pages/AdminReviewsPage";
import { AdminComplaintsPage } from "./pages/AdminComplaintsPage";
import { AdminComplaintDetailPage } from "./pages/AdminComplaintDetailPage";
import { AdminAccountsPage } from "./pages/AdminAccountsPage";
import { DashboardDetailPage } from "./pages/DashboardDetailPage";
import { CatalogPage } from "./pages/catalog/CatalogPage";
import { ProductDetailPage } from "./pages/catalog/ProductDetailPage";
import { ServiceCatalogPage } from "./pages/catalog/ServiceCatalogPage";
import { ServiceDetailPage } from "./pages/catalog/ServiceDetailPage";
import { ServiceBookingPage } from "./pages/catalog/ServiceBookingPage";
import { ProductFormPage } from "./pages/catalog/ProductFormPage";
import { ProductManagementPage } from "./pages/catalog/ProductManagementPage";
import { ServiceFormPage } from "./pages/catalog/ServiceFormPage";
import { ServiceManagementPage } from "./pages/catalog/ServiceManagementPage";
import { CategoryManagementPage } from "./pages/catalog/CategoryManagementPage";
import { ProtectedRoute } from "./routes/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      <Route path="masuk" element={<LoginPage />} />
      <Route path="daftar" element={<RegisterPage />} />

      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="katalog" element={<CatalogPage />} />
        <Route path="produk/:id" element={<ProductDetailPage />} />
        <Route path="jasa" element={<ServiceCatalogPage />} />
        <Route path="jasa/:id" element={<ServiceDetailPage />} />
        <Route path="keranjang" element={<CartPage />} />
      </Route>

      <Route element={<DashboardLayout />}>
        <Route
          path="jasa/:id/booking"
          element={
            <ProtectedRoute roles={["pembeli"]}>
              <ServiceBookingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="checkout"
          element={
            <ProtectedRoute roles={["pembeli"]}>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="pesanan"
          element={
            <ProtectedRoute roles={["pembeli"]}>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="pesanan/:id"
          element={
            <ProtectedRoute roles={["pembeli"]}>
              <OrderDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="akun"
          element={
            <ProtectedRoute>
              <AccountPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="akun/alamat"
          element={
            <ProtectedRoute roles={["pembeli"]}>
              <AddressBookPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="area-pembeli"
          element={
            <ProtectedRoute roles={["pembeli"]}>
              <PembeliAreaPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="laporan"
          element={
            <ProtectedRoute roles={["admin", "pimpinan"]}>
              <LaporanPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="laporan/pimpinan"
          element={
            <ProtectedRoute roles={["admin", "pimpinan"]}>
              <LaporanPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="laporan/produk/:id"
          element={
            <ProtectedRoute roles={["admin", "pimpinan"]}>
              <DashboardDetailPage kind="PRODUCT" />
            </ProtectedRoute>
          }
        />
        <Route
          path="laporan/jasa/:id"
          element={
            <ProtectedRoute roles={["admin", "pimpinan"]}>
              <DashboardDetailPage kind="SERVICE" />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/pesanan"
          element={
            <ProtectedRoute roles={["admin", "pimpinan"]}>
              <AdminOrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/pesanan/:id"
          element={
            <ProtectedRoute roles={["admin", "pimpinan"]}>
              <AdminOrderDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/ulasan"
          element={
            <ProtectedRoute roles={["admin", "pimpinan"]}>
              <AdminReviewsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/komplain"
          element={
            <ProtectedRoute roles={["admin", "pimpinan"]}>
              <AdminComplaintsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/komplain/:id"
          element={
            <ProtectedRoute roles={["admin", "pimpinan"]}>
              <AdminComplaintDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/akun"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminAccountsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/produk/tambah"
          element={
            <ProtectedRoute roles={["admin"]}>
              <ProductFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/produk/:id/edit"
          element={
            <ProtectedRoute roles={["admin"]}>
              <ProductFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/produk"
          element={
            <ProtectedRoute roles={["admin"]}>
              <ProductManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/jasa/tambah"
          element={
            <ProtectedRoute roles={["admin"]}>
              <ServiceFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/jasa/:id/edit"
          element={
            <ProtectedRoute roles={["admin"]}>
              <ServiceFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/jasa"
          element={
            <ProtectedRoute roles={["admin"]}>
              <ServiceManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/kategori"
          element={
            <ProtectedRoute roles={["admin"]}>
              <CategoryManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
