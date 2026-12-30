import type { Projection } from "../iso/iso-kit";

export const WIDTH = 640;
export const HEIGHT = 500;
/** The one camera everything on the bench is drawn with. */
export const VIEW: Projection = { origin: [320, 318], scale: 1.55, azimuth: 45, elevation: 40 };
/** Where the light comes from, for every shadow. */
export const SUN: [number, number, number] = (() => {
  const [x, y, z] = [-0.52, 0.3, 0.8];
  const n = Math.hypot(x, y, z);
  return [x / n, y / n, z / n];
})();
