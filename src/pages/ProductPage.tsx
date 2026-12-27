import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Share2 } from "lucide-react";
import { ErrorNotice } from "../components/store/Notices";
import { Gallery } from "../components/store/Gallery";
import { WhatsAppIcon } from "../components/store/Icons";
import { api, ApiError } from "../lib/api";
import { categoryLabel, naira, productEnquiry, whatsappUrl } from "../lib/format";
import type { Product } from "../types";

export default function ProductPage({ cached }: { cached: Product[] | null }) {
  const { slug = "" } = useParams();
  return <Detail key={slug} slug={slug} initial={cached?.find((p) => p.slug === slug)} />;
}

function Detail({ slug, initial }: { slug: string; initial?: Product }) {
  const [product, setProduct] = useState(initial);
  const [error, setError] = useState<ApiError | null>(null);
  const [shared, setShared] = useState("");

  // Always refetch: the cached copy may be out of date on price or stock.
  const load = useCallback(() => {
    setError(null);
    api.product(slug).then(setProduct, (e: ApiError) => {
      setError(e);
      if (e.status === 404) setProduct(undefined);
    });
  }, [slug]);
  useEffect(load, [load]);

  useEffect(() => {
    document.title = product ? `${product.name} | Hayah Luxury` : "Product | Hayah Luxury";
  }, [product]);

  async function share(p: Product) {
    const url = `${window.location.origin}/product/${p.slug}`;
    try {
      if (navigator.share) await navigator.share({ title: p.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setShared("Link copied");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setShared(`Copy this link: ${url}`);
    }
  }

  return (
    <div className="wrap section">
      <Link className="back" to="/#shop"><ArrowLeft size={18} aria-hidden="true" /> All products</Link>
      {!product && error?.status === 404 && (
        <div className="notice">
          <h1>No longer listed</h1>
          <p>This product has been removed from the shop.</p>
          <Link className="btn" to="/#shop">See the collection</Link>
        </div>
      )}
      {!product && error && error.status !== 404 && <ErrorNotice message={error.message} retry={load} />}
      {!product && !error && (
        <div className="product">
          <p className="sr-only" role="status">Loading product</p>
          <div className="photo skeleton" />
        </div>
      )}
      {product && (
        <article className="product">
          <Gallery images={product.images} name={product.name} />
          <div>
            <p className="category">{categoryLabel(product.category)}</p>
            <h1>{product.name}</h1>
            <p className="price">{naira(product.price)}</p>
            <p className={product.status === "sold_out" ? "status sold" : "status"}>
              {product.status === "sold_out" ? "Sold out" : "Available"}
            </p>
            <a
              className="btn order"
              href={whatsappUrl(productEnquiry(product))}
              target="_blank"
              rel="noopener"
              onClick={() => api.enquiry(product.id)}
            >
              <WhatsAppIcon /> {product.status === "sold_out" ? "Ask about restock on WhatsApp" : "Order on WhatsApp"}
            </a>
            <button type="button" className="btn btn-ghost order" onClick={() => share(product)}>
              <Share2 size={18} aria-hidden="true" /> Share
            </button>
            <p className="shared" role="status">{shared}</p>
            {product.description && <p className="description">{product.description}</p>}
          </div>
        </article>
      )}
    </div>
  );
}
