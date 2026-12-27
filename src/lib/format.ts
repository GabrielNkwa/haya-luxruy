import { CATEGORIES, SHOP } from "../config";
import type { Category, Product } from "../types";

export const naira = (price: number | null) => (price === null ? "Ask for price" : `₦${price.toLocaleString("en-NG")}`);

export const categoryLabel = (id: Category) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const mediaUrl = (key: string) => `/media/${key}`;

export const whatsappUrl = (message: string) => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(message)}`;

export function productEnquiry(p: Product, origin = window.location.origin) {
  const price = p.price === null ? "" : ` (${naira(p.price)})`;
  const ask = p.status === "sold_out" ? "Will it be restocked?" : "Is it available?";
  return `Hello ${SHOP.name}, I'm interested in the ${p.name}${price}. ${ask}\n${origin}/product/${p.slug}`;
}

export const generalEnquiry = `Hello ${SHOP.name}, I'd like to ask about your jewelry.`;
