import { useEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Contact } from "../components/store/Contact";
import { ProductCard } from "../components/store/ProductCard";
import { EmptyShop, ErrorNotice } from "../components/store/Notices";
import { CATEGORIES } from "../config";
import { categoryLabel } from "../lib/format";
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

  const featured = products?.filter((p) => p.featured).slice(0, 4) ?? [];
  const used = CATEGORIES.filter((c) => c.id === category || products?.some((p) => p.category === c.id));
  const shown = products?.filter(
    (p) =>
      (!category || p.category === category) &&
      (!needle || `${p.name} ${p.description} ${categoryLabel(p.category)}`.toLowerCase().includes(needle)),
  ) ?? [];

  return (
    <>
      <section className="hero">
        <div className="wrap hero-inner">
          <img src="/brand/logo.png" alt="" width={489} height={512} />
          <div>
            <h1>Carefully curated jewelry and accessories</h1>
            <p>Non-tarnish, high quality pieces in stylish designs. Choose what you like and order on WhatsApp from Lugbe, Abuja.</p>
            <Link className="btn" to={{ hash: "shop", search: params.toString() }}>See the collection</Link>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="wrap section" aria-labelledby="featured-title">
          <h2 id="featured-title">Featured</h2>
          <ul className="grid">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </ul>
        </section>
      )}

      <section className="wrap section" id="shop" aria-labelledby="shop-title">
        <h2 id="shop-title">Shop</h2>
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
              <label className="search">
                <span className="sr-only">Search products</span>
                <input type="search" placeholder="Search products" value={query} onChange={(e) => setParam("q", e.target.value)} />
              </label>
            </div>
            <p className="sr-only" role="status">{shown.length} {shown.length === 1 ? "product" : "products"} shown</p>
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
