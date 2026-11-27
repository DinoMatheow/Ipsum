export function BasketballField() {
  return (
    <svg
      className="absolute inset-0 size-full"
      viewBox="0 0 700 420"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="wood"
          width="110"
          height="420"
          patternUnits="userSpaceOnUse"
        >
          <rect width="110" height="420" fill="#493927" />
          <path
            d="M0 80H110M0 160H110M0 240H110M0 320H110"
            stroke="#6c5037"
            strokeWidth="2"
            opacity=".5"
          />
        </pattern>
      </defs>
      <rect width="700" height="420" fill="url(#wood)" />
      <g fill="none" stroke="rgba(245,222,188,.65)" strokeWidth="2.5">
        <rect x="18" y="18" width="664" height="384" />
        <line x1="350" y1="18" x2="350" y2="402" />
        <circle cx="350" cy="210" r="60" />
        <path d="M18 93H165V327H18M18 130H103V290H18M165 92 A118 118 0 0 1 165 328" />
        <path d="M682 93H535V327H682M682 130H597V290H682M535 92 A118 118 0 0 0 535 328" />
        <circle cx="38" cy="210" r="22" />
        <circle cx="662" cy="210" r="22" />
      </g>
    </svg>
  )
}
