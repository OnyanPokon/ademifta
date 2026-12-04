import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { App } from "antd";
import { useAuth } from "./AuthContext";
import type { Cart } from "../api/cartOrders";
import * as api from "../api/cartOrdersApi";
import { clearGuestCart, readGuestCart } from "../utils/guestCart";
import { getErrorMessage } from "../api/client";

interface CartContextValue {
  cart: Cart | null;
  loading: boolean;
  refresh: () => Promise<void>;
  addItem: (data: { productId: string; variantId?: string | null; qty: number; replaceCart?: boolean }) => Promise<Cart | null>;
  updateQty: (id: string, qty: number) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clear: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { message, modal } = App.useApp();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user || user.role !== "pembeli") { setCart(null); return; }
    setLoading(true);
    try {
      const data = await api.getCart();
      setCart(data);
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  }, [user]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!user || user.role !== "pembeli") { if (mounted) setCart(null); return; }
      setLoading(true);
      try {
        const guest = readGuestCart();
        let data: Cart;
        if (guest.length > 0) {
          try {
            data = await api.mergeCart(guest, false);
            clearGuestCart();
          } catch (e: any) {
            if (e?.response?.status === 409 && e?.response?.data?.code === "CART_KIND_CONFLICT") {
              data = await new Promise<Cart>((resolve, reject) => {
                modal.confirm({
                  title: "Ganti keranjang aktif?",
                  content: "Keranjang akun Anda berisi jenis pesanan berbeda dengan keranjang tamu. Pilih ganti untuk memakai keranjang tamu, atau batalkan untuk mempertahankan keranjang akun.",
                  okText: "Ganti dengan Keranjang Tamu",
                  cancelText: "Pertahankan Keranjang Akun",
                  onOk: async () => {
                    try {
                      const replaced = await api.mergeCart(guest, true);
                      clearGuestCart();
                      resolve(replaced);
                    } catch (err) { reject(err); }
                  },
                  onCancel: () => {
                    clearGuestCart();
                    api.getCart().then(resolve).catch(reject);
                  },
                });
              });
            } else throw e;
          }
        } else {
          data = await api.getCart();
        }
        if (mounted) setCart(data);
      } catch (e) {
        console.error(e);
      } finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, [user, modal]);

  const addItem = useCallback(async (data: { productId: string; variantId?: string | null; qty: number; replaceCart?: boolean }) => {
    if (!user || user.role !== "pembeli") return null;
    try {
      const next = await api.addCartItem(data);
      setCart(next);
      return next;
    } catch (e: any) {
      if (e?.response?.status === 409 && e?.response?.data?.code === "CART_KIND_CONFLICT") throw e;
      message.error(getErrorMessage(e, "Gagal menambah ke keranjang"));
      return null;
    }
  }, [user, message]);

  const updateQty = useCallback(async (id: string, qty: number) => {
    try { setCart(await api.updateCartItem(id, qty)); }
    catch (e) { message.error(getErrorMessage(e, "Gagal memperbarui jumlah")); }
  }, [message]);

  const removeItem = useCallback(async (id: string) => {
    try { setCart(await api.removeCartItem(id)); }
    catch (e) { message.error(getErrorMessage(e, "Gagal menghapus item")); }
  }, [message]);

  const clear = useCallback(async () => {
    try { setCart(await api.clearCart()); }
    catch (e) { message.error(getErrorMessage(e, "Gagal mengosongkan keranjang")); }
  }, [message]);

  const value = useMemo(() => ({ cart, loading, refresh, addItem, updateQty, removeItem, clear }), [cart, loading, refresh, addItem, updateQty, removeItem, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus digunakan dalam CartProvider");
  return ctx;
}
