import { generalEnquiry, whatsappUrl } from "../../lib/format";
import { SocialLinks } from "./Contact";
import { WhatsAppIcon } from "./Icons";

export function ErrorNotice({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="notice" role="alert">
      <p>{message}</p>
      <button type="button" className="btn" onClick={retry}>Try again</button>
    </div>
  );
}

export function EmptyShop() {
  return (
    <div className="notice contact">
      <p>No products are listed yet. Message us on WhatsApp to ask what is available, or follow us to see new pieces.</p>
      <a className="btn" href={whatsappUrl(generalEnquiry)} target="_blank" rel="noopener">
        <WhatsAppIcon /> Message on WhatsApp
      </a>
      <ul><SocialLinks /></ul>
    </div>
  );
}
