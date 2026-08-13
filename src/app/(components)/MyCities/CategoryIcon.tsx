import React from "react";
import { RoleCategory } from "@/app/(components)/MyCities/types";

type CategoryIconProps = {
  category: RoleCategory;
  className?: string;
  size?: number;
  color?: string;
};

const PATHS: Record<RoleCategory, React.ReactElement[]> = {
  mine: [
    <circle key="head" cx="12" cy="8" r="3.4" />,
    <path key="body" d="M5.5 19.5a6.5 6.5 0 0 1 13 0" />,
  ],
  family: [
    <path
      key="heart"
      d="M12 20.2S4.8 15.6 4.8 10.8A3.9 3.9 0 0 1 12 8.6a3.9 3.9 0 0 1 7.2 2.2c0 4.8-7.2 9.4-7.2 9.4Z"
    />,
  ],
  friends: [
    <circle key="head" cx="9" cy="8.5" r="3.1" />,
    <path key="body" d="M3.4 19.4a5.6 5.6 0 0 1 11.2 0" />,
    <path key="head2" d="M16.2 5.9a3.1 3.1 0 0 1 0 5.9" />,
    <path key="body2" d="M17.4 14.2a5.6 5.6 0 0 1 3.2 5.2" />,
  ],
  places: [
    <path
      key="pin"
      d="M12 21.2s6.6-5.9 6.6-10.6A6.6 6.6 0 0 0 5.4 10.6C5.4 15.3 12 21.2 12 21.2Z"
    />,
    <circle key="dot" cx="12" cy="10.4" r="2.4" />,
  ],
};

const CategoryIcon = ({
  category,
  className,
  size,
  color,
}: CategoryIconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke={color ?? "currentColor"}
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    className={className}
    width={size}
    height={size}
  >
    {PATHS[category]}
  </svg>
);

export const HomeIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    className={className}
  >
    <path d="M4 10.6 12 4.2l8 6.4V19a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 19Z" />
    <path d="M9.8 20.2v-5.4h4.4v5.4" />
  </svg>
);

export default CategoryIcon;
