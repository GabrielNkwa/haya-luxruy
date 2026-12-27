import { useEffect } from "react";
import { Link } from "react-router-dom";

export default function NotFound() {
  useEffect(() => {
    document.title = "Page not found | Hayah Luxury";
  }, []);
  return (
    <div className="wrap section notice">
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <Link className="btn" to="/">Go to the shop</Link>
    </div>
  );
}
