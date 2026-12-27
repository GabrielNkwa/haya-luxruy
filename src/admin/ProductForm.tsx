import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CATEGORIES } from "../config";
import { api } from "../lib/api";
import type { Category, Product, Status } from "../types";
import PhotoPicker from "./PhotoPicker";
import { STATUSES, useLeaveGuard, useSession } from "./session";
import { usePhotos } from "./usePhotos";

/** Loads the product when editing, and offers "add another" after a new one is saved. */
export default function ProductForm() {
  const { id } = useParams();
  const { fail } = useSession();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [savedName, setSavedName] = useState("");

  const load = useCallback(() => {
    if (!id) return;
    setError("");
    api.adminProducts().then(
      (list) => {
        const found = list.find((p) => p.id === id);
        if (found) setProduct(found);
        else setError("This product no longer exists.");
      },
      (e) => setError(fail(e)),
    );
  }, [id, fail]);
  useEffect(load, [load]);

  if (savedName) {
    return (
      <div className="adm-narrow adm-card">
        <h1>Saved</h1>
        <p role="status">{savedName} has been added.</p>
        <div className="adm-row">
          <button type="button" className="btn" onClick={() => setSavedName("")}>Add another</button>
          <Link to="/admin" className="btn btn-ghost">Back to products</Link>
        </div>
      </div>
    );
  }
  if (id && !product) {
    return error ? (
      <>
        <p className="adm-error" role="alert">{error}</p>
        <div className="adm-row">
          <button type="button" className="btn" onClick={load}>Try again</button>
          <Link to="/admin" className="btn btn-ghost">Back to products</Link>
        </div>
      </>
    ) : (
      <p role="status">Loading…</p>
    );
  }
  return <Fields product={product} onCreated={setSavedName} />;
}

function Fields({ product, onCreated }: { product: Product | null; onCreated: (name: string) => void }) {
  const { fail, dirty } = useSession();
  const guard = useLeaveGuard();
  const navigate = useNavigate();
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState<Category | "">(product?.category ?? "");
  const [price, setPrice] = useState(product?.price?.toString() ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [status, setStatus] = useState<Status>(product?.status ?? "available");
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const picker = usePhotos(product?.images ?? []);
  const { photos, uploading, failed } = picker;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const snapshot = JSON.stringify([name, category, price, description, status, featured, photos.map((p) => p.image?.key ?? p.id)]);
  const start = useRef(snapshot);
  const changed = snapshot !== start.current;
  useEffect(() => {
    dirty.current = changed;
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed, dirty]);
  useEffect(() => () => void (dirty.current = false), [dirty]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (uploading || saving) return;
    const digits = price.replace(/[₦,\s]/g, "");
    if (name.trim().length < 2) return setError("Give the product a name (at least 2 characters).");
    if (!category) return setError("Pick a category.");
    if (digits && (!/^\d+$/.test(digits) || Number(digits) > 100_000_000))
      return setError("Enter the price as a whole number of naira, up to 100,000,000.");
    if (failed) return setError("Retry or remove the photos that did not upload.");
    setError("");
    setSaving(true);
    const input = {
      name: name.trim(), category, price: digits ? Number(digits) : null, description: description.trim(), status, featured,
      images: photos.flatMap((p) => (p.image ? [p.image] : [])),
    };
    try {
      if (product) await api.updateProduct(product.id, input);
      else await api.createProduct(input);
      dirty.current = false;
      if (product) navigate("/admin", { state: { notice: `Saved ${input.name}.` } });
      else onCreated(input.name);
    } catch (err) {
      setError(fail(err));
      setSaving(false);
    }
  }

  return (
    <form className="adm-form adm-narrow" onSubmit={submit} noValidate>
      <h1>{product ? "Edit product" : "Add product"}</h1>
      <PhotoPicker {...picker} />
      <label>
        Name
        <input value={name} maxLength={120} required onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Category
        <select value={category} required onChange={(e) => setCategory(e.target.value as Category)}>
          <option value="" disabled>Choose a category</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>
      <label>
        Price in naira (optional)
        <input inputMode="numeric" value={price} placeholder="Leave empty for “Ask for price”" onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label>
        Description
        <textarea rows={5} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label>
        Status
        <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
      <label className="adm-check">
        <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
        Featured (shown first in the shop)
      </label>
      <div className="adm-actions">
        {error && <p className="adm-error" role="alert">{error}</p>}
        <div className="adm-row">
          <button type="submit" className="btn" disabled={saving || uploading > 0}>
            {uploading ? "Uploading photos…" : saving ? "Saving…" : "Save product"}
          </button>
          <Link to="/admin" className="btn btn-ghost" onClick={guard}>Cancel</Link>
        </div>
      </div>
    </form>
  );
}
