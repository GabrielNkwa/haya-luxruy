import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { mediaUrl, naira, productEnquiry, whatsappUrl } from "../../lib/format";
import type { Product } from "../../types";
import { WhatsAppIcon } from "./Icons";

export function ProductCard({ product: p }: { product: Product }) {
  const sold = p.status === "sold_out";
  const image = p.images[0];
  return (
    <li className="card">
      <Link to={`/product/${p.slug}`}>
        <div className="photo">
          {image ? (
            <img src={mediaUrl(image.thumb)} alt="" loading="lazy" decoding="async" />
          ) : (
            <img className="no-photo" src="/brand/logo.png" alt="" loading="lazy" />
          )}
          {sold && <span className="badge">Sold out</span>}
        </div>
        <h3>{p.name}</h3>
        <p className="price">{naira(p.price)}</p>
      </Link>
      <a
        className="btn btn-ghost"
        href={whatsappUrl(productEnquiry(p))}
        target="_blank"
        rel="noopener"
        onClick={() => api.enquiry(p.id)}
        aria-label={sold ? `Ask about restock of ${p.name} on WhatsApp` : `Order ${p.name} on WhatsApp`}
      >
        <WhatsAppIcon /> {sold ? "Ask" : "Order"}
      </a>
    </li>
  );
}
