import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { Footer, Header } from "../components/store/Layout";
import { api } from "../lib/api";
import type { Product } from "../types";
import Home from "./Home";
import ProductPage from "./ProductPage";
import ContactPage from "./ContactPage";
import NotFound from "./NotFound";
import { WhatsAppIcon } from "../components/store/Icons";
import { generalEnquiry, whatsappUrl } from "../lib/format";
import "../styles/store.css";

/** Top on a new page, saved position on back/forward, target element for #links. */
function useScroll() {
  const { key, pathname, hash } = useLocation();
  const type = useNavigationType();
  const saved = useRef(new Map<string, number>());
  const lastPath = useRef(pathname);

  useEffect(() => {
    history.scrollRestoration = "manual";
    return () => void (history.scrollRestoration = "auto");
  }, []);

  useLayoutEffect(() => {
    const samePage = lastPath.current === pathname;
    lastPath.current = pathname;
    const y = saved.current.get(key);
    if (type === "POP" && y !== undefined) window.scrollTo({ top: y, behavior: "instant" });
    else if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else if (!samePage) window.scrollTo({ top: 0, behavior: "instant" });
    const save = () => saved.current.set(key, window.scrollY);
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [key, pathname, hash, type]);
}

export default function Store() {
  // Held here so returning from a product page does not download the list again.
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const { pathname } = useLocation();
  useScroll();

  const load = useCallback(() => {
    if (pending.current) return;
    pending.current = true;
    setError("");
    api.products()
      .then(setProducts, (e: Error) => setError(e.message))
      .finally(() => (pending.current = false));
  }, []);

  return (
    <div className="store">
      <a className="skip" href="#main">Skip to content</a>
      <Header showWhatsApp={!pathname.startsWith("/product/")} />
      <main id="main">
        <Routes>
          <Route index element={<Home products={products} error={error} load={load} />} />
          <Route path="product/:slug" element={<ProductPage cached={products} />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      {!pathname.startsWith("/product/") && (
        <a className="float-wa" href={whatsappUrl(generalEnquiry)} target="_blank" rel="noopener">
          <WhatsAppIcon size={20} /> WhatsApp us
        </a>
      )}
    </div>
  );
}
