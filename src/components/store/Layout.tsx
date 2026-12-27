import { Link } from "react-router-dom";
import { SHOP } from "../../config";
import { generalEnquiry, whatsappUrl } from "../../lib/format";
import { WhatsAppIcon } from "./Icons";

export function Header({ showWhatsApp }: { showWhatsApp: boolean }) {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link className="brand" to="/">
          <img src="/brand/logo.png" alt="" width={489} height={512} />
          <span>
            {SHOP.name}
            <small>Jewelry | Accessories</small>
          </span>
        </Link>
        <nav aria-label="Main">
          <Link to="/#shop">Shop</Link>
          <Link className="wide-only" to="/#how">How to order</Link>
          <Link to="/contact">Contact</Link>
          {showWhatsApp && (
            <a className="header-wa" href={whatsappUrl(generalEnquiry)} target="_blank" rel="noopener" aria-label="Message us on WhatsApp">
              <WhatsAppIcon size={22} />
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>{SHOP.name}, {SHOP.address}</p>
      </div>
    </footer>
  );
}
