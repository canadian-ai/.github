/**
 * One loop, in seconds: a sheet lands on the mat, is creased and folded into a dart, and flies off.
 * Everything here is a pure function of time, so the page, the still picture and the checks all see the same thing.
 */
import { FLAT, HOME, LENGTH, PRESSED, type Fold, type Placement, type Pose } from "./model";

const DEG = Math.PI / 180;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const soft = (x: number) => x * x * (3 - 2 * x);
const softer = (x: number) => x * x * x * (x * (6 * x - 15) + 10);
const landing = (x: number) => 1 - Math.pow(1 - x, 3);
const mix = (a: number, b: number, x: number) => a + (b - a) * x;

/* When each fold starts and ends. The last third of a fold is the crease being pressed. */
const CENTRE = [0.95, 2.35] as const;
const REOPEN = [2.35, 3.2] as const;
const CORNERS = [[3.15, 4.45], [3.95, 5.25]] as const;
const EDGES = [[5.2, 6.6], [6.05, 7.45]] as const;
const BODY = [7.6, 8.65] as const;
const WINGS = [[8.5, 9.6], [8.75, 9.85]] as const;
const OPEN = [9.8, 10.55] as const;
const LAUNCH = 10.6;
const GONE = 16;
export const LOOP = 15.7;
/** The moment shown before the script runs, and to anyone who asks for less motion. */
export const STILL = 11.72;

/** The steps, for the words beside the drawing. */
export const STEPS: { from: number; text: string }[] = [
  { from: 0, text: "One sheet of paper" },
  { from: CENTRE[0], text: "Crease the centre" },
  { from: CORNERS[0][0], text: "Corners to the centre" },
  { from: EDGES[0][0], text: "Edges to the centre" },
  { from: BODY[0], text: "Fold in half" },
  { from: WINGS[0][0], text: "Wings down" },
  { from: LAUNCH - 0.1, text: "Let it fly" },
];
export const stepAt = (t: number) => STEPS.reduce((now, step, index) => (t >= step.from ? index : now), 0);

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
  [0, 0, 0], [2, 46, 22], [-22, 76, 34], [-68, 56, 36], [-88, -4, 38], [-58, -62, 40],
  [6, -80, 42], [58, -40, 48], [78, 40, 66], [90, 150, 104], [98, 290, 156],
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

/** The pose at `t` seconds into the loop. */
export function poseAt(t: number): Pose {
  const reopening = t >= REOPEN[0];
  const centre: Fold = reopening ? (t >= REOPEN[1] ? FLAT : { fold: Math.PI * (1 - softer(span(t, ...REOPEN))), curl: 26 * Math.sin(Math.PI * span(t, ...REOPEN)) }) : over(t, CENTRE, 40);
  const arrive = landing(span(t, 0, 0.9));
  const open = soft(span(t, ...OPEN));
  return {
    centre,
    corner: [over(t, CORNERS[0], 27), over(t, CORNERS[1], 27)],
    edge: [over(t, EDGES[0], 22), over(t, EDGES[1], 22)],
    body: t >= BODY[0] ? Math.max(1e-4, mix(BODY_SHUT * softer(span(t, ...BODY)), BODY_OPEN, open)) : 0,
    wing: [wing(t, WINGS[0]), wing(t, WINGS[1])],
    marked: { centre: reopening },
    place: t < 0.9 ? { at: [0, -250 * (1 - arrive), 5 * (1 - arrive)], yaw: 0, pitch: 0, roll: 0 } : flight(t),
  };
}

/** The bone folder that presses each crease: where its tip is, which way its handle points, how far it is off the paper. */
export interface Tool {
  tip: [number, number];
  angle: number;
  lift: number;
}
const REST: Tool = { tip: [73, 44], angle: 90 * DEG, lift: 0 };
type Stroke = { from: number; to: number; a: [number, number]; b: [number, number]; angle: number };
const press = ([from, to]: readonly [number, number]) => ({ from: mix(from, to, 0.63), to: mix(from, to, 0.985) });
const S = LENGTH - 50;
const STROKES: Stroke[] = [
  { ...press(CENTRE), a: [0, LENGTH - 8], b: [0, 6], angle: 14 * DEG },
  { ...press(CORNERS[0]), a: [6, LENGTH - 6], b: [47, S + 3], angle: 52 * DEG },
  { ...press(CORNERS[1]), a: [-6, LENGTH - 6], b: [-47, S + 3], angle: 128 * DEG },
  { ...press(EDGES[0]), a: [4, LENGTH - 10], b: [47, LENGTH - 113], angle: 30 * DEG },
  { ...press(EDGES[1]), a: [-4, LENGTH - 10], b: [-47, LENGTH - 113], angle: 150 * DEG },
];
export const toolAt = (t: number): Tool => {
  const stops: { t: number; tool: Tool }[] = [{ t: STROKES[0]!.from - 0.6, tool: REST }];
  for (const stroke of STROKES) stops.push({ t: stroke.from, tool: { tip: stroke.a, angle: stroke.angle, lift: 0 } }, { t: stroke.to, tool: { tip: stroke.b, angle: stroke.angle, lift: 0 } });
  stops.push({ t: STROKES[STROKES.length - 1]!.to + 0.6, tool: REST });
  if (t <= stops[0]!.t || t >= stops[stops.length - 1]!.t) return REST;
  const next = stops.findIndex((stop) => stop.t > t);
  const a = stops[next - 1]!;
  const b = stops[next]!;
  const raw = span(t, a.t, b.t);
  const x = soft(raw);
  const pressing = next % 2 === 0;
  return {
    tip: [mix(a.tool.tip[0], b.tool.tip[0], x), mix(a.tool.tip[1], b.tool.tip[1], x)],
    angle: mix(a.tool.angle, b.tool.angle, x),
    lift: pressing ? 0 : 16 * Math.sin(Math.PI * raw),
  };
};
/** While the sheet is flat the folder is above it; after that it lies on the mat, below the plane. */
export const toolOnTop = (t: number) => t > STROKES[0]!.from - 0.6 && t < STROKES[STROKES.length - 1]!.to + 0.6;
