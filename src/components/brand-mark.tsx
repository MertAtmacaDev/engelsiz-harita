// Logo: a map pin on a rounded square. Decorative, the site name is always written next to it.
export function BrandMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="9" fill="#2563eb" />
      <path
        d="M16 6.5c-4.14 0-7.5 3.2-7.5 7.15 0 5.1 6.2 11.2 6.9 11.86a.85.85 0 0 0 1.2 0c.7-.66 6.9-6.76 6.9-11.86 0-3.95-3.36-7.15-7.5-7.15Z"
        fill="#ffffff"
      />
      <circle cx="16" cy="13.6" r="2.9" fill="#2563eb" />
    </svg>
  );
}
