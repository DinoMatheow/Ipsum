export function VolleyballField() {
  return (
    <svg
      className="absolute inset-0 size-full"
      viewBox="0 0 700 420"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect width="700" height="420" fill="#243b35" />
      <path d="M0 0H350V420H0Z" fill="#29443b" />
      <g fill="none" stroke="rgba(230,242,230,.54)" strokeWidth="2">
        <rect x="18" y="18" width="664" height="384" />
        <line x1="350" y1="18" x2="350" y2="402" />
        <line x1="194" y1="18" x2="194" y2="402" strokeDasharray="5 5" />
        <line x1="18" y1="210" x2="682" y2="210" strokeDasharray="5 5" />
        <circle cx="350" cy="210" r="9" />
      </g>
    </svg>
  )
}
