// WhatsApp and Facebook do not run JavaScript, so the product's title, price and photo are written
// into the HTML here. A shared /product/<slug> link then shows that product's card.
import type { Env } from "./http";
import { findPublic } from "./products";

export async function productPage(req: Request, env: Env, slug: string) {
  const page = await env.ASSETS.fetch(new Request(new URL("/", req.url)));
  const product = await findPublic(env, slug).catch(() => null);
  if (!product) return page;
  const origin = new URL(req.url).origin;
  const price = product.price === null ? "" : ` | ₦${product.price.toLocaleString("en-NG")}`;
  const title = `${product.name}${price} | Hayah Luxury`;
  const description = product.description.slice(0, 160) || "Order on WhatsApp from Hayah Luxury, Abuja.";
  const photo = (product.images as { key: string }[])[0];
  const values: Record<string, string> = {
    "og:title": title,
    "og:description": description,
    "og:url": `${origin}/product/${product.slug}`,
    "og:image": photo ? `${origin}/media/${photo.key}` : `${origin}/brand/og.jpg`,
  };
  return new HTMLRewriter()
    .on("title", { element: (e) => void e.setInnerContent(title) })
    .on("meta[name=description]", { element: (e) => void e.setAttribute("content", description) })
    .on("meta[property]", {
      element: (e) => {
        const value = values[e.getAttribute("property") ?? ""];
        if (value) e.setAttribute("content", value);
      },
    })
    .transform(page);
}
