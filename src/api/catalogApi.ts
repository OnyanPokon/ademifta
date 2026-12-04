import api from "./client";
import type { Category, CategoryKind, Product, ProductListResult, ProductStatus } from "./catalog";

export async function getCategories(kind?: CategoryKind) {
  const res = await api.get<{ categories: Category[] }>("/categories", { params: kind ? { kind } : undefined });
  return res.data.categories;
}
export async function createCategory(name: string, kind: CategoryKind = "PRODUCT") {
  const res = await api.post<{ category: Category }>("/categories", { name, kind });
  return res.data.category;
}
export async function updateCategory(id: string, name: string, kind?: CategoryKind) {
  const res = await api.put<{ category: Category }>(`/categories/${id}`, { name, ...(kind ? { kind } : {}) });
  return res.data.category;
}
export async function deleteCategory(id: string) {
  await api.delete(`/categories/${id}`);
}

export type ProductPayload = {
  name: string; description: string; categoryId: string; basePrice: number; unit: string;
  status: ProductStatus; isFeatured: boolean; hasVariants: boolean; stock: number;
  images: { imageKey: string; imageUrl: string; isPrimary?: boolean }[];
  variants: { id?: string; name: string; price: number; stock: number }[];
};

export async function getProducts(params: Record<string, any>) {
  const res = await api.get<ProductListResult>("/products", { params });
  return res.data;
}
export async function getAdminProducts(params: Record<string, any>) {
  const res = await api.get<ProductListResult>("/products/admin", { params });
  return res.data;
}
export async function getProduct(id: string) {
  const res = await api.get<{ product: Product }>(`/products/${id}`);
  return res.data.product;
}
export async function getAdminProduct(id: string) {
  const res = await api.get<{ product: Product }>(`/products/${id}/admin`);
  return res.data.product;
}
export async function createProduct(data: ProductPayload) {
  const res = await api.post<{ product: Product }>("/products", data);
  return res.data.product;
}
export async function updateProduct(id: string, data: ProductPayload) {
  const res = await api.put<{ product: Product }>(`/products/${id}`, data);
  return res.data.product;
}
