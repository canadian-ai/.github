/**
 * The plane's half of the loop, in seconds: a sheet is pulled onto the mat, creased and folded into a dart, and flies off.
 * Everything here is a pure function of time, so the page, the still picture and the checks all see the same thing.
 */
import { FLAT, HOME, PRESSED, type Fold, type Placement, type Pose } from "./model";

const DEG = Math.PI / 180;
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
export const soft = (x: number) => x * x * (3 - 2 * x);
const softer = (x: number) => x * x * x * (x * (6 * x - 15) + 10);
export const mix = (a: number, b: number, x: number) => a + (b - a) * x;

/* When each fold starts and ends. The last third of a fold is the crease being pressed. */
export const CENTRE = [1.35, 2.75] as const;
export const REOPEN = [2.8, 3.6] as const;
export const CORNERS = [[3.85, 5.45], [4.25, 5.85]] as const;
export const EDGES = [[6.0, 7.6], [6.4, 8.0]] as const;
export const BODY = [8.3, 9.3] as const;
export const WINGS = [[9.2, 10.3], [9.4, 10.5]] as const;
export const OPEN = [10.45, 11.15] as const;
export const LAUNCH = 11.5;
const GONE = 16.6;
/** Out of sight from here on. */
export const FLOWN = 16.1;
const FED = 1.2;

/** Roll the paper over, then press the crease flat. */
function over(t: number, [from, to]: readonly [number, number], curl: number): Fold {
  const p = span(t, from, to);
  if (p <= 0) return FLAT;
  if (p >= 1) return PRESSED;
  const turn = softer(clamp(p / 0.7));
  const press = soft(clamp((p - 0.62) / 0.38));
  return { fold: Math.max(1e-4, Math.PI * turn), curl: curl * (1 - 0.55 * turn) * (1 - press) };
}

const WING_SHUT = -168 * DEG;
const WING_OPEN = -73 * DEG;
const BODY_SHUT = 89.2 * DEG;
const BODY_OPEN = 83 * DEG;

function wing(t: number, [from, to]: readonly [number, number]): Fold {
  const p = span(t, from, to);
  if (p <= 0) return FLAT;
  const down = softer(clamp(p / 0.78));
  const open = soft(span(t, ...OPEN));
  return { fold: Math.min(-1e-4, mix(WING_SHUT * down, WING_OPEN, open)), curl: 8 * (1 - soft(p)) };
}

/* The flight: once round over the mat, banking left, then away to the upper right. (u, v, w) from the mat's centre. */
const ROUTE: [number, number, number][] = [
  [0, 0, 0], [2, 42, 26], [-12, 70, 46], [-40, 62, 60], [-52, 14, 62], [-36, -42, 56],
  [10, -66, 52], [44, -34, 58], [42, 34, 84], [16, 140, 126], [-10, 285, 176],
];
const SAMPLES = 400;
const PATH = (() => {
  const points: [number, number, number][] = [];
  const last = ROUTE.length - 1;
  for (let i = 0; i <= SAMPLES; i++) {
    const f = (i / SAMPLES) * last;
    const k = Math.min(last - 1, Math.floor(f));
    const x = f - k;
    const p = [ROUTE[Math.max(0, k - 1)]!, ROUTE[k]!, ROUTE[k + 1]!, ROUTE[Math.min(last, k + 2)]!];
    points.push([0, 1, 2].map((axis) => {
      const [a, b, c, d] = p.map((q) => q[axis]!) as [number, number, number, number];
      return 0.5 * (2 * b + (c - a) * x + (2 * a - 5 * b + 4 * c - d) * x * x + (3 * b - a - 3 * c + d) * x * x * x);
    }) as [number, number, number]);
  }
  const lengths = [0];
  for (let i = 1; i <= SAMPLES; i++) lengths.push(lengths[i - 1]! + Math.hypot(...[0, 1, 2].map((a) => points[i]![a]! - points[i - 1]![a]!)));
  return { points, lengths, total: lengths[SAMPLES]! };
})();
function along(distance: number): [number, number, number] {
  const d = Math.max(0, Math.min(PATH.total, distance));
  let low = 0;
  let high = SAMPLES;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (PATH.lengths[middle]! <= d) low = middle;
    else high = middle;
  }
  const x = (d - PATH.lengths[low]!) / (PATH.lengths[high]! - PATH.lengths[low]! || 1);
  return [0, 1, 2].map((a) => mix(PATH.points[low]![a]!, PATH.points[high]![a]!, x)) as [number, number, number];
}
/* Gathers speed after the launch, holds it round the turn, and quickens away. */
const RUN = (() => {
  const steps = [0];
  for (let i = 1; i <= SAMPLES; i++) {
    const x = i / SAMPLES;
    steps.push(steps[i - 1]! + 0.12 + 0.88 * soft(clamp(x / 0.2)) + 0.5 * soft(clamp((x - 0.72) / 0.28)));
  }
  return steps.map((s) => s / steps[SAMPLES]!);
})();
const distanceAt = (x: number) => {
  const f = clamp(x) * SAMPLES;
  const k = Math.min(SAMPLES - 1, Math.floor(f));
  return PATH.total * mix(RUN[k]!, RUN[k + 1]!, f - k);
};
const turnBetween = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

function flight(t: number): Placement {
  const pull = 0.42;
  if (t < LAUNCH) return HOME;
  /* Drawn back a little, like an arm before a throw. */
  const back = -11 * Math.sin(Math.PI * clamp((t - LAUNCH) / (pull * 2)) ) * (t < LAUNCH + pull * 2 ? 1 : 0);
  const rise = soft(span(t, LAUNCH, LAUNCH + pull));
  const x = (t - LAUNCH - pull * 0.8) / (GONE - LAUNCH - pull * 0.8);
  const d = distanceAt(x);
  const at = along(d);
  const ahead = along(d + 9);
  const behind = along(d - 9);
  const further = along(d + 34);
  const heading = Math.atan2(ahead[0] - behind[0], ahead[1] - behind[1]);
  const later = Math.atan2(further[0] - at[0], further[1] - at[1]);
  const climb = Math.atan2(ahead[2] - behind[2], Math.hypot(ahead[0] - behind[0], ahead[1] - behind[1]));
  const free = soft(clamp(d / 40));
  return {
    at: [at[0], at[1] + back, at[2] + 7 * rise],
    yaw: heading * free,
    pitch: mix(0.1 * rise, climb * 0.75 + 0.03, free),
    roll: free * Math.max(-0.62, Math.min(0.62, turnBetween(heading, later) * 1.15)) + 0.03 * Math.sin(t * 3.1) * free,
  };
}

/** The paper at `t` seconds into the loop. */
export function poseAt(t: number): Pose {
  const reopening = t >= REOPEN[0];
  const centre: Fold = reopening ? (t >= REOPEN[1] ? FLAT : { fold: Math.PI * (1 - softer(span(t, ...REOPEN))), curl: 26 * Math.sin(Math.PI * span(t, ...REOPEN)) }) : over(t, CENTRE, 40);
  const arrive = span(t, 0, FED);
  const away = 235 * (1 - arrive) * (1 - arrive) * (1 + 0.4 * arrive);
  const open = soft(span(t, ...OPEN));
  return {
    centre,
    corner: [over(t, CORNERS[0], 27), over(t, CORNERS[1], 27)],
    edge: [over(t, EDGES[0], 22), over(t, EDGES[1], 22)],
    body: t >= BODY[0] ? Math.max(1e-4, mix(BODY_SHUT * softer(span(t, ...BODY)), BODY_OPEN, open)) : 0,
    wing: [wing(t, WINGS[0]), wing(t, WINGS[1])],
    marked: { centre: reopening },
    place: t < FED ? { at: [0, -away, 3 * (1 - arrive)], yaw: 0, pitch: 0, roll: 0 } : flight(t),
  };
}
