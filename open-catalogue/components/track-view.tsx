"use client";

import { useEffect } from "react";
import { track } from "@vercel/analytics";

/** Records one page or surface event when it mounts. Only public catalogue metadata is sent. */
export function TrackView({ event, properties }: { event: string; properties?: Record<string, string | number | boolean> }) {
  const key = JSON.stringify(properties ?? {});
  useEffect(() => {
    track(event, JSON.parse(key) as Record<string, string | number | boolean>);
  }, [event, key]);
  return null;
}
