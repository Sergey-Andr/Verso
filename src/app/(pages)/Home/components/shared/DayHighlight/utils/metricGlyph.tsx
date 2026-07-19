const GLYPH_STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function MetricGlyph({ kind }: { kind: string }) {
  const svgProps = {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
  } as const;
  switch (kind) {
    case "wind":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M3 8h10a2.5 2.5 0 1 0-2.5-2.5M3 16h12a2.5 2.5 0 1 1-2.5 2.5M3 12h7"
          />
        </svg>
      );
    case "humidity":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11Z"
          />
        </svg>
      );
    case "cloud":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M7 17h9a4 4 0 0 0 .6-7.96A5.5 5.5 0 0 0 6 10.06 3.5 3.5 0 0 0 7 17Z"
          />
        </svg>
      );
    case "air":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M5 19c-1-6 3-12 14-13 .5 7-3 13-10 13-2 0-3-.2-4-.6Z"
          />
          <path {...GLYPH_STROKE} d="M7 18c4-4 6-6 8-9" />
        </svg>
      );
    case "uv":
      return (
        <svg {...svgProps}>
          <circle {...GLYPH_STROKE} cx="12" cy="12" r="4" />
          <path
            {...GLYPH_STROKE}
            d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18"
          />
        </svg>
      );
    case "rain":
      return (
        <svg {...svgProps}>
          <path
            {...GLYPH_STROKE}
            d="M7 14h9a4 4 0 0 0 .6-7.96A5.5 5.5 0 0 0 6 7.06 3.5 3.5 0 0 0 7 14Z"
          />
          <path
            {...GLYPH_STROKE}
            d="M8.5 16.5 7.5 19M12.5 16.5l-1 2.5M16.5 16.5l-1 2.5"
          />
        </svg>
      );
    default:
      return null;
  }
}
