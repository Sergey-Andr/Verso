import React from "react";
import cx from "clsx";

const MetricCard = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <li
      className={cx(
        "relative z-50 flex h-[138px] w-full flex-col p-4",
        className,
      )}
    >
      {children}
      <div className="surface-card absolute top-0 left-0 -z-1 h-full w-full rounded-3xl" />
    </li>
  );
};

export default MetricCard;
