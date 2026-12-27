import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Store from "./pages/Store";

// The admin code is only downloaded by someone who opens /admin.
const AdminApp = lazy(() => import("./admin/AdminApp"));

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="/*" element={<Store />} />
      </Routes>
    </Suspense>
  );
}
