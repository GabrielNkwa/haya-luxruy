import { useState, type TouchEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { api } from "../../lib/api";
import { mediaUrl, naira, productEnquiry, whatsappUrl } from "../../lib/format";
import type { Product } from "../../types";

/** The featured band: one card faces forward, its neighbours turn away behind it. Moves only when asked. */
export function Stage({ products }: { products: Product[] }) {
  const [index, setIndex] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const count = products.length;
  const active = index % count;
  const move = (by: number) => setIndex((active + by + count) % count);

  function swipe(e: TouchEvent) {
    const dx = start === null ? 0 : e.changedTouches[0].clientX - start;
    if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
    setStart(null);
  }

  return (
    <section className="stage" aria-labelledby="stage-title">
      <div className="wrap">
        <h2 id="stage-title">Featured pieces</h2>
        <ul onTouchStart={(e) => setStart(e.touches[0].clientX)} onTouchEnd={swipe}>
          {products.map((p, i) => {
            let offset = (i - active + count) % count;
            if (offset > count / 2) offset -= count;
            const place = offset === 0 ? "front" : offset === 1 ? "right" : offset === -1 || (count === 2 && offset) ? "left" : "back";
            const front = place === "front";
            return (
              <li key={p.id} className={place} inert={place === "back"}>
                {p.images[0] && <img src={mediaUrl(p.images[0].key)} alt="" loading={front ? "eager" : "lazy"} />}
                {front ? (
                  <div>
                    <h3><Link to={`/product/${p.slug}`}>{p.name}</Link></h3>
                    <p>{naira(p.price)}</p>
                    <a className="btn" href={whatsappUrl(productEnquiry(p))} target="_blank" rel="noopener" onClick={() => api.enquiry(p.id)}>
                      Order on WhatsApp <ArrowRight size={18} aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <button type="button" onClick={() => setIndex(i)} aria-label={`Show ${p.name}`} />
                )}
              </li>
            );
          })}
        </ul>
        {count > 1 && (
          <div className="dots">
            {products.map((p, i) => (
              <button key={p.id} type="button" aria-label={`Featured ${i + 1}: ${p.name}`} aria-current={i === active} onClick={() => setIndex(i)} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
