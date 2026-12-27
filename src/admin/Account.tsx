import { useState, type FormEvent } from "react";
import { LogOut } from "lucide-react";
import { api } from "../lib/api";
import { useSession } from "./session";

export default function Account() {
  const { user, fail, signedOut } = useSession();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [outError, setOutError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setDone("");
    if (next.length < 10) return setError("The new password needs at least 10 characters.");
    if (next !== again) return setError("The two new passwords do not match.");
    setError("");
    setBusy(true);
    try {
      await api.changePassword(current, next);
      setCurrent("");
      setNext("");
      setAgain("");
      setDone("Password changed. Your other devices are now signed out.");
    } catch (err) {
      setError(fail(err));
    }
    setBusy(false);
  }

  async function signOut() {
    setOutError("");
    try {
      await api.logout();
      signedOut();
    } catch (err) {
      setOutError(fail(err));
    }
  }

  return (
    <div className="adm-narrow">
      <h1>Account</h1>
      <p>Signed in as {user.name || user.email} ({user.email}).</p>
      <form className="adm-form adm-card" onSubmit={submit}>
        <h2>Change password</h2>
        {/* Lets password managers file the new password under the right account. */}
        <input type="email" autoComplete="username" value={user.email} readOnly hidden />
        <label>
          Current password
          <input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label>
          New password (10 characters or more)
          <input type="password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        <label>
          New password again
          <input type="password" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} />
        </label>
        {error && <p className="adm-error" role="alert">{error}</p>}
        {done && <p className="adm-ok" role="status">{done}</p>}
        <button type="submit" className="btn" disabled={busy}>{busy ? "Saving…" : "Change password"}</button>
      </form>
      <p>
        <button type="button" className="btn btn-ghost" onClick={signOut}>
          <LogOut size={18} aria-hidden="true" /> Sign out
        </button>
      </p>
      {outError && <p className="adm-error" role="alert">{outError}</p>}
    </div>
  );
}
