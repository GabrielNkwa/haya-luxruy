import { useEffect, useRef } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Contact } from "../components/store/Contact";
import { ProductCard } from "../components/store/ProductCard";
import { Stage } from "../components/store/Stage";
import { EmptyShop, ErrorNotice } from "../components/store/Notices";
import { CATEGORIES } from "../config";
import { categoryLabel, mediaUrl, naira } from "../lib/format";
import type { Product } from "../types";

interface Props { products: Product[] | null; error: string; load: () => void }

export default function Home({ products, error, load }: Props) {
  const [params, setParams] = useSearchParams();
  const category = CATEGORIES.find((c) => c.id === params.get("category"))?.id;
  const query = params.get("q") ?? "";
  const needle = query.trim().toLowerCase();

  useEffect(() => {
    document.title = "Hayah Luxury | Jewelry and accessories in Lugbe, Abuja";
  }, []);
  useEffect(() => {
    if (!products) load();
  }, [products, load]);

  // The grid pushes #how and #contact down when it arrives, so scroll to the target again.
  const { hash } = useLocation();
  const waiting = useRef(!products);
  useEffect(() => {
    if (!products || !waiting.current) return;
    waiting.current = false;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [products, hash]);

  function setParam(name: string, value: string) {
    setParams((old) => {
      const next = new URLSearchParams(old);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    }, { replace: true, preventScrollReset: true });
  }

  const picked = products?.filter((p) => p.featured) ?? [];
  const featured = (picked.length > 0 ? picked : products ?? []).slice(0, 6);
  const latest = [...(products ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).filter((p) => !featured.includes(p)).slice(0, 4);
  const used = CATEGORIES.filter((c) => c.id === category || products?.some((p) => p.category === c.id));
  const shown = products?.filter(
    (p) =>
      (!category || p.category === category) &&
      (!needle || `${p.name} ${p.description} ${categoryLabel(p.category)}`.toLowerCase().includes(needle)),
  ) ?? [];

  return (
    <>
      <section className="intro">
        <div className="wrap">
          <h1>Carefully curated <span>jewelry and accessories</span></h1>
          <p>Non-tarnish, high quality pieces in stylish designs. Order on WhatsApp from Lugbe, Abuja.</p>
          <label className="search">
            <Search size={20} aria-hidden="true" />
            <span className="sr-only">Search products</span>
            <input type="search" placeholder="Search sets, earrings, bracelets" value={query}
              onChange={(e) => setParam("q", e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && document.getElementById("shop")?.scrollIntoView()} />
          </label>
          {used.length > 0 && (
            <div className="tiles">
              {used.map((c) => {
                const cover = products?.find((p) => p.category === c.id)?.images[0];
                return (
                  <Link key={c.id} className="tile" to={{ hash: "shop", search: `?category=${c.id}` }}>
                    {cover && <img src={mediaUrl(cover.thumb)} alt="" />}
                    <span>{c.label}</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {featured.length > 0 && <Stage products={featured} />}

      {latest.length > 0 && (
        <section className="wrap section latest" aria-labelledby="latest-title">
          <h2 id="latest-title">Latest arrivals</h2>
          <ul>
            {latest.map((p) => (
              <li key={p.id}>
                <Link to={`/product/${p.slug}`}>
                  {p.images[0] && <img src={mediaUrl(p.images[0].thumb)} alt="" loading="lazy" />}
                  <span><strong>{p.name}</strong>{naira(p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wrap section" id="shop" aria-labelledby="shop-title">
        <h2 id="shop-title">Explore <span>Hayah Luxury</span></h2>
        {error && !products && <ErrorNotice message={error} retry={load} />}
        {!error && !products && (
          <>
            <p className="sr-only" role="status">Loading products</p>
            <ul className="grid" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <li key={i} className="card"><div className="photo skeleton" /></li>)}
            </ul>
          </>
        )}
        {products?.length === 0 && <EmptyShop />}
        {products && products.length > 0 && (
          <>
            <div className="filters">
              <div className="chips" role="group" aria-label="Category">
                <button type="button" aria-pressed={!category} onClick={() => setParam("category", "")}>All</button>
                {used.map((c) => (
                  <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setParam("category", c.id)}>
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="count" role="status">{shown.length} {shown.length === 1 ? "product" : "products"}</p>
            {shown.length > 0 ? (
              <ul className="grid">
                {shown.map((p) => <ProductCard key={p.id} product={p} />)}
              </ul>
            ) : (
              <div className="notice">
                <p>{needle ? `Nothing matches "${query.trim()}".` : "Nothing in this category yet."}</p>
                <button type="button" className="btn btn-ghost" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>
                  Show everything
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <section className="how" id="how" aria-labelledby="how-title">
        <div className="wrap">
          <h2 id="how-title">How ordering works</h2>
          <ol>
            <li><h3>Pick</h3><p>Browse the collection and open any piece you like.</p></li>
            <li><h3>Tap WhatsApp</h3><p>Your message opens with the product name and link already filled in.</p></li>
            <li><h3>Arrange</h3><p>Agree on delivery or pickup with us in the chat.</p></li>
          </ol>
        </div>
      </section>

      <Contact />
    </>
  );
}
