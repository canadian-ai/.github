"use client";

import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { track } from "@vercel/analytics";

type TrackedLinkProps = ComponentPropsWithoutRef<"a"> & {
  event: string;
  properties?: Record<string, string | number | boolean>;
};

/** A link that records one privacy-safe, outbound or navigation event before the browser follows it. */
export const TrackedLink = forwardRef<HTMLAnchorElement, TrackedLinkProps>(function TrackedLink({ event, properties, onClick, ...props }, ref) {
  return (
    <a
      {...props}
      ref={ref}
      onClick={(click) => {
        onClick?.(click);
        if (!click.defaultPrevented) track(event, properties);
      }}
    />
  );
});
