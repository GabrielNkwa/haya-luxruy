import { createContext, useContext, type MouseEvent, type MutableRefObject } from "react";
import type { Status, User } from "../types";

export interface Session {
  user: User;
  /** Turns a thrown value into a message. A 401 also brings up the sign-in screen. */
  fail: (e: unknown) => string;
  signedOut: () => void;
  /** True while a form holds unsaved changes. */
  dirty: MutableRefObject<boolean>;
}

export const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("Missing session");
  return session;
}

/** onClick for in-app links: asks before unsaved changes are thrown away. */
export function useLeaveGuard() {
  const { dirty } = useSession();
  return (e: MouseEvent) => {
    if (!dirty.current) return;
    if (window.confirm("Leave without saving your changes?")) dirty.current = false;
    else e.preventDefault();
  };
}

export const STATUSES: { id: Status; label: string }[] = [
  { id: "available", label: "Available" },
  { id: "sold_out", label: "Sold out" },
  { id: "hidden", label: "Hidden" },
];
