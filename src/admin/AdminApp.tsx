import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { SHOP } from "../config";
import { api, ApiError } from "../lib/api";
import type { User } from "../types";
import Account from "./Account";
import Login from "./Login";
import ProductForm from "./ProductForm";
import ProductList from "./ProductList";
import { SessionContext, useLeaveGuard, type Session } from "./session";
import "./admin.css";

export default function AdminApp() {
  // undefined while checking, null when signed out.
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState("");
  const dirty = useRef(false);

  const check = useCallback(() => {
    setError("");
    api.me().then(setUser, (e: Error) => {
      if (e instanceof ApiError && e.status === 401) setUser(null);
      else setError(e.message);
    });
  }, []);
  useEffect(check, [check]);

  useEffect(() => {
    const title = document.title;
    document.title = `Admin | ${SHOP.name}`;
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.append(meta);
    return () => {
      document.title = title;
      meta.remove();
    };
  }, []);

  const fail = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) setExpired(true);
    return e instanceof Error ? e.message : "Something went wrong. Try again.";
  }, []);
  const signedOut = useCallback(() => {
    setUser(null);
    setExpired(false);
  }, []);

  const session = useMemo<Session | null>(() => (user ? { user, fail, signedOut, dirty } : null), [user, fail, signedOut]);

  if (user === undefined) {
    return (
      <div className="adm adm-center">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button type="button" className="btn" onClick={check}>Try again</button>
          </>
        ) : (
          <p role="status">Loading…</p>
        )}
      </div>
    );
  }

  return (
    <div className="adm">
      {(!user || expired) && (
        <Login
          notice={expired ? "Your session ended. Sign in again to carry on." : ""}
          onSignedIn={(u) => {
            setUser(u);
            setExpired(false);
          }}
        />
      )}
      {/* Stays mounted while the session is renewed, so a half-filled form is not lost. */}
      {session && (
        <SessionContext.Provider value={session}>
          <div hidden={expired}>
            <Shell />
          </div>
        </SessionContext.Provider>
      )}
    </div>
  );
}

function Shell() {
  const guard = useLeaveGuard();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <header className="adm-head">
        <div className="adm-wrap">
          <Link to="/admin" className="adm-brand" onClick={guard}>{SHOP.name}</Link>
          <nav aria-label="Admin">
            <NavLink to="/admin" end onClick={guard}>Products</NavLink>
            <NavLink to="/admin/account" onClick={guard}>Account</NavLink>
          </nav>
        </div>
      </header>
      <main className="adm-wrap adm-main">
        <Routes>
          <Route index element={<ProductList />} />
          <Route path="new" element={<ProductForm key="new" />} />
          <Route path="edit/:id" element={<ProductForm key={pathname} />} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </>
  );
}
