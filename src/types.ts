export type Category = "sets" | "necklaces" | "earrings" | "bracelets" | "rings" | "accessories";
export type Status = "available" | "sold_out" | "hidden";

/** R2 keys; turn into URLs with mediaUrl(). */
export interface ProductImage { key: string; thumb: string }

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  /** Whole naira. null means "ask for price". */
  price: number | null;
  description: string;
  status: Status;
  featured: boolean;
  images: ProductImage[];
  createdAt: string;
  /** Admin responses only. */
  enquiries?: number;
  updatedAt?: string;
}

export type ProductInput = Pick<Product, "name" | "category" | "price" | "description" | "status" | "featured" | "images">;

export interface User { id: string; email: string; name: string; role: "owner" | "admin" | "staff" }
