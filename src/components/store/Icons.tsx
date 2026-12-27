// lucide has no brand marks, so these two are drawn here.
export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21l1.7-4.8A9 9 0 1 1 8 19.400z" />
      <path fill="currentColor" stroke="none" d="M9 7.5c-.8.5-1.200 1.400-.9 2.500.8 2.800 3.200 5.200 6 6 1.100.3 2-.1 2.500-.9l.1-1.200-2.300-1.100-.9 1.100c-1.500-.6-2.700-1.800-3.400-3.300l1.100-.9-1-2.300z" />
    </svg>
  );
}

export function InstagramIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.500" cy="6.500" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
