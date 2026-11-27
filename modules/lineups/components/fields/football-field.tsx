export function FootballField() {
  return (
    <svg
      className="absolute inset-0 size-full"
      viewBox="0 0 700 420"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="grass"
          width="100"
          height="420"
          patternUnits="userSpaceOnUse"
        >
          <rect width="50" height="420" fill="#1a3025" />
          <rect x="50" width="50" height="420" fill="#1d3629" />
        </pattern>
      </defs>
      <rect width="700" height="420" fill="url(#grass)" />
      <g fill="none" stroke="rgba(226,239,226,.48)" strokeWidth="2">
        <rect x="18" y="18" width="664" height="384" />
        <line x1="350" y1="18" x2="350" y2="402" />
        <circle cx="350" cy="210" r="67" />
        <circle cx="350" cy="210" r="3" fill="rgba(226,239,226,.6)" />
        <rect x="18" y="114" width="100" height="192" />
        <rect x="18" y="157" width="43" height="106" />
        <rect x="582" y="114" width="100" height="192" />
        <rect x="639" y="157" width="43" height="106" />
        <path d="M118 164 Q162 210 118 256 M582 164 Q538 210 582 256" />
        <rect x="-2" y="173" width="20" height="74" />
        <rect x="682" y="173" width="20" height="74" />
      </g>
    </svg>
  )
}
