import React from "react";
import cx from "clsx";
import Image from "next/image";

export function CardLabel({
  icon,
  glyph,
  accent,
  alt,
  className,
  children,
}: {
  icon?: string;
  glyph?: React.ReactNode;
  accent?: string;
  alt?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h4
      className={cx(
        "flex items-center gap-1.5 text-[11px] tracking-[0.14em] text-white/55 uppercase",
        className,
      )}
    >
      {glyph ? (
        <span
          aria-hidden
          className="shrink-0"
          style={accent ? { color: accent } : undefined}
        >
          {glyph}
        </span>
      ) : (
        icon && (
          <Image
            src={icon}
            alt={alt ?? ""}
            width={14}
            height={14}
            loading="lazy"
            className="h-3.5 w-3.5 shrink-0"
          />
        )
      )}
      <span className="truncate">{children}</span>
    </h4>
  );
}
