import { useEffect } from "react";
import { Contact } from "../components/store/Contact";

export default function ContactPage() {
  useEffect(() => {
    document.title = "Contact | Hayah Luxury";
  }, []);
  return <Contact heading="h1" />;
}
