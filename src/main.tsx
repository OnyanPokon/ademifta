import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ConfigProvider, App as AntApp } from "antd";
import idID from "antd/locale/id_ID";
import "antd/dist/reset.css";
import "./index.css";
import App from "./App";
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ConfigProvider
      locale={idID}
      theme={{
        token: {
          colorPrimary: "#0B5ED7",
          colorInfo: "#0B5ED7",
          colorSuccess: "#2E7D32",
          colorWarning: "#FFB800",
          colorError: "#E53935",
          borderRadius: 8,
          borderRadiusLG: 12,
          borderRadiusSM: 8,
          fontFamily:
            '"Plus Jakarta Sans", Inter, "DM Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          colorBgContainer: "#ffffff",
          colorBgLayout: "#ffffff",
          colorBorder: "#E5E7EB",
          colorBorderSecondary: "#EFEFEF",
          colorTextHeading: "#111111",
          colorText: "#555555",
          colorTextSecondary: "#8C8C8C",
          controlHeight: 42,
          fontSize: 14,
        },
        components: {
          Button: { controlHeight: 42, borderRadius: 8, fontWeight: 600, primaryShadow: "none" },
          Input: { controlHeight: 42, borderRadius: 8, activeBorderColor: "#0B5ED7" },
          Select: { controlHeight: 42, borderRadius: 8 },
          InputNumber: { controlHeight: 42, borderRadius: 8 },
          DatePicker: { controlHeight: 42, borderRadius: 8 },
          Segmented: { controlHeight: 40 },
          Card: { borderRadiusLG: 12 },
          Table: {
            borderRadius: 10,
            headerBg: "#F5F6F8",
            headerColor: "#555555",
            rowHoverBg: "#F5F6F8",
          },
          Modal: { borderRadiusLG: 16 },
          Menu: { itemBorderRadius: 8 },
          Tag: { borderRadiusSM: 6 },
        },
      }}
    >
      <AntApp>
        <BrowserRouter>
          <AuthProvider>
            <CartProvider>
              <App />
            </CartProvider>
          </AuthProvider>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>,
);
