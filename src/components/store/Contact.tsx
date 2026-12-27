import { MapPin, Music2 } from "lucide-react";
import { SHOP } from "../../config";
import { generalEnquiry, whatsappUrl } from "../../lib/format";
import { InstagramIcon, WhatsAppIcon } from "./Icons";

export function SocialLinks() {
  return (
    <>
      <li>
        <a href={SHOP.instagram} target="_blank" rel="noopener">
          <InstagramIcon /> <span>Instagram {SHOP.instagramHandle}</span>
        </a>
      </li>
      <li>
        <a href={SHOP.tiktok} target="_blank" rel="noopener">
          <Music2 size={20} aria-hidden="true" /> <span>TikTok {SHOP.tiktokHandle}</span>
        </a>
      </li>
    </>
  );
}

export function Contact({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  return (
    <section className="wrap section contact" id="contact" aria-labelledby="contact-title">
      <Heading id="contact-title">Contact</Heading>
      <ul>
        <li>
          <a href={whatsappUrl(generalEnquiry)} target="_blank" rel="noopener">
            <WhatsAppIcon size={20} /> <span>WhatsApp {SHOP.phoneDisplay}</span>
          </a>
        </li>
        <SocialLinks />
        <li className="address">
          <MapPin size={20} aria-hidden="true" /> <address>{SHOP.address}</address>
        </li>
      </ul>
    </section>
  );
}
