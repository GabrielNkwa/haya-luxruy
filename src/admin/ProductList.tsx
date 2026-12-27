import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ImageOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { categoryLabel, mediaUrl, naira } from "../lib/format";
import type { Product, ProductInput, Status } from "../types";
import { STATUSES, useSession } from "./session";

const toInput = ({ name, category, price, description, status, featured, images }: Product): ProductInput => ({
  name, category, price, description, status, featured, images,
});

export default function ProductList() {
  const { fail } = useSession();
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Status | "all">("all");
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    setLoadError("");
    api.adminProducts().then(setProducts, (e) => setLoadError(fail(e)));
  }, [fail]);
  useEffect(load, [load]);

  async function run(id: string, action: () => Promise<void>) {
    setBusy((b) => ({ ...b, [id]: true }));
    setErrors((x) => ({ ...x, [id]: "" }));
    try {
      await action();
    } catch (e) {
      const message = fail(e);
      setErrors((x) => ({ ...x, [id]: message }));
    }
    setBusy((b) => ({ ...b, [id]: false }));
  }

  const change = (p: Product, patch: Partial<ProductInput>) =>
    run(p.id, async () => {
      const saved = await api.updateProduct(p.id, { ...toInput(p), ...patch });
      // The update response may carry a newer tap count than the list.
      setProducts((list) => list && list.map((x) => (x.id === p.id ? saved : x)));
    });

  function remove(p: Product) {
    if (!window.confirm(`Delete "${p.name}" and its photos? This cannot be undone.`)) return;
    void run(p.id, async () => {
      await api.deleteProduct(p.id);
      setProducts((list) => list && list.filter((x) => x.id !== p.id));
    });
  }

  const needle = query.trim().toLowerCase();
  const shown = (products ?? []).filter(
    (p) => (filter === "all" || p.status === filter) && `${p.name} ${categoryLabel(p.category)}`.toLowerCase().includes(needle),
  );

  return (
    <>
      <div className="adm-title">
        <h1>Products</h1>
        <Link to="/admin/new" className="btn">
          <Plus size={18} aria-hidden="true" /> Add product
        </Link>
      </div>
      {notice && <p className="adm-ok" role="status">{notice}</p>}
      <div className="adm-filters">
        <label>
          Search
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label>
          Status
          <select value={filter} onChange={(e) => setFilter(e.target.value as Status | "all")}>
            <option value="all">All</option>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
      </div>

      {loadError && (
        <p className="adm-error" role="alert">
          {loadError} <button type="button" className="btn btn-ghost" onClick={load}>Try again</button>
        </p>
      )}
      {!products && !loadError && <p role="status">Loading products…</p>}
      {products && (
        <p className="adm-muted" role="status">
          {!products.length ? "No products yet. Add your first one." : `${shown.length} of ${products.length} shown`}
        </p>
      )}

      <ul className="adm-list">
        {shown.map((p) => (
          <li key={p.id} className="adm-item">
            {p.images[0] ? (
              <img className="adm-thumb" src={mediaUrl(p.images[0].thumb)} alt="" loading="lazy" />
            ) : (
              <span className="adm-thumb"><ImageOff aria-hidden="true" /></span>
            )}
            <div className="adm-info">
              <h2>{p.name}</h2>
              <p><strong>{naira(p.price)}</strong></p>
              <p className="adm-muted">{categoryLabel(p.category)}</p>
              <p className="adm-muted">{p.enquiries ?? 0} WhatsApp {p.enquiries === 1 ? "tap" : "taps"}</p>
            </div>
            <div className="adm-controls">
              <select aria-label={`Status of ${p.name}`} value={p.status} disabled={busy[p.id]}
                onChange={(e) => void change(p, { status: e.target.value as Status })}>
                {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
              <button type="button" className={`btn ${p.featured ? "" : "btn-ghost"}`} aria-pressed={p.featured} disabled={busy[p.id]}
                onClick={() => void change(p, { featured: !p.featured })}>
                <Star size={18} aria-hidden="true" fill={p.featured ? "currentColor" : "none"} /> Featured
              </button>
              <Link to={`/admin/edit/${p.id}`} className="btn btn-ghost" aria-label={`Edit ${p.name}`}>
                <Pencil size={18} aria-hidden="true" /> Edit
              </Link>
              <button type="button" className="btn btn-ghost adm-danger" aria-label={`Delete ${p.name}`} disabled={busy[p.id]} onClick={() => remove(p)}>
                <Trash2 size={18} aria-hidden="true" /> Delete
              </button>
            </div>
            {errors[p.id] && <p className="adm-error" role="alert">{errors[p.id]}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
