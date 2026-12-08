export default function PointMap({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  const href = `https://maps.google.com/maps?q=${encodeURIComponent(label)}&z=15`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 text-sm font-semibold text-brand underline-offset-4 hover:underline ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21s-7-5.1-7-11a7 7 0 1 1 14 0c0 5.9-7 11-7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
      {label}
    </a>
  );
}