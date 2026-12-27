import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Share2 } from "lucide-react";
import { api } from "../../lib/api";
import { categoryLabel, mediaUrl, naira, productEnquiry, whatsappUrl } from "../../lib/format";
import type { Product } from "../../types";
import { WhatsAppIcon } from "./Icons";

export function ProductCard({ product: p }: { product: Product }) {
  const [copied, setCopied] = useState(false);
  const sold = p.status === "sold_out";
  const image = p.images[0];

  async function share() {
    const url = `${window.location.origin}/product/${p.slug}`;
    try {
      if (navigator.share) await navigator.share({ title: p.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* the share sheet was closed */
    }
  }

  return (
    <li className="card">
      <Link to={`/product/${p.slug}`}>
        <div className="photo">
          {image ? (
            <img src={mediaUrl(image.thumb)} alt="" loading="lazy" decoding="async" />
          ) : (
            <img className="no-photo" src="/brand/logo.png" alt="" loading="lazy" />
          )}
          <span className={sold ? "pill sold" : "pill"}>{sold ? "Sold out" : "Available"}</span>
        </div>
        <p className="price">{naira(p.price)}</p>
        <h3>{p.name}</h3>
        <p className="kind">{categoryLabel(p.category)}</p>
      </Link>
      <div className="card-actions">
        <button type="button" className="icon-btn" onClick={share} aria-label={copied ? "Link copied" : `Share ${p.name}`}>
          {copied ? <Check size={18} /> : <Share2 size={18} />}
        </button>
        <a
          className="icon-btn gold"
          href={whatsappUrl(productEnquiry(p))}
          target="_blank"
          rel="noopener"
          onClick={() => api.enquiry(p.id)}
          aria-label={sold ? `Ask about restock of ${p.name} on WhatsApp` : `Order ${p.name} on WhatsApp`}
        >
          <WhatsAppIcon />
        </a>
      </div>
    </li>
  );
}
