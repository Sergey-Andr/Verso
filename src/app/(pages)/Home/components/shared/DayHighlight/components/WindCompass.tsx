export function WindCompass({ deg }: { deg: number }) {
  return (
    <svg width="46" height="46" viewBox="0 0 44 44" aria-hidden>
      <circle
        cx="22"
        cy="22"
        r="18.5"
        fill="none"
        stroke="rgba(255,255,255,0.18)"
      />
      <g
        fill="rgba(255,255,255,0.4)"
        fontSize="7"
        fontFamily="Arial"
        textAnchor="middle"
      >
        <text x="22" y="9">
          N
        </text>
        <text x="22" y="39">
          S
        </text>
        <text x="37" y="24.5">
          E
        </text>
        <text x="7" y="24.5">
          W
        </text>
      </g>
      <g transform={`rotate(${deg} 22 22)`}>
        <path d="M22 8 L25 22 L22 20 L19 22 Z" fill="#b397fd" />
        <path d="M22 36 L19 22 L22 24 L25 22 Z" fill="rgba(255,255,255,0.35)" />
      </g>
    </svg>
  );
}
