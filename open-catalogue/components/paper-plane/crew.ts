/** What the two arms do, and when: fold the plane and throw it, then put the boat together and carry it off. */
import type { Point3 } from "../iso/iso-kit";
import { follow, LENGTH, placer, toWorld } from "./model";
import { BASE, type Hand, type Side } from "./robot";
import { BODY, CENTRE, clamp, CORNERS, EDGES, FLOWN, LAUNCH, mix, OPEN, poseAt, REOPEN, soft, span, WINGS } from "./timeline";

/* ---- The boat: which part goes on when. Each arm needs `TRIP` seconds to fetch the next one. ---- */
export interface Load {
  id: string;
  side: Side;
  /** Where the claw holds it, how far the hand leans, and where it hovers before setting it down. */
  hold: Point3;
  lean: number;
  from: Point3;
}
const TRIP = 1.75;
const FETCH = 0.92;
const FIRST = FLOWN + 0.95;
const above: Point3 = [0, 0, 24];
const near: Point3 = [0, 28, 10];
const far: Point3 = [0, -28, 12];
/* The left arm works on the near side and the stern, the right arm on the far side and the bow, so they never cross. */
const LOADS: Record<Side, (Omit<Load, "side"> & { turn: number })[]> = {
  right: [
    { id: "stand", turn: 0, hold: [0, -8, 4], lean: 0.5, from: above },
    { id: "ribs-fore", turn: 1, hold: [31, -14, 35], lean: 0.6, from: above },
    { id: "ribs-mid", turn: 2, hold: [-4, -17, 32], lean: 0.6, from: above },
    { id: "far-low", turn: 3, hold: [-4, -15, 18], lean: 0.7, from: far },
    { id: "far-mid", turn: 4, hold: [-4, -18, 26], lean: 0.7, from: far },
    { id: "far-top", turn: 5, hold: [-4, -18, 32], lean: 0.7, from: far },
    { id: "deck", turn: 6, hold: [6, -4, 30], lean: 0.6, from: above },
    { id: "bow", turn: 7, hold: [48, -5, 44], lean: 0.7, from: above },
    { id: "fore", turn: 8, hold: [32, 0, 62], lean: 1.1, from: above },
    { id: "fore-sails", turn: 9, hold: [36, -15, 65], lean: 1.2, from: [0, -30, 10] },
    { id: "jibs", turn: 10, hold: [52, 0, 60], lean: 1.2, from: [0, -30, 10] },
  ],
  left: [
    { id: "keel", turn: 0.5, hold: [-20, 0, 11], lean: 0.5, from: above },
    { id: "ribs-aft", turn: 1.5, hold: [-39, 14, 38], lean: 0.6, from: above },
    { id: "near-low", turn: 2.5, hold: [-14, 16, 18], lean: 0.8, from: near },
    { id: "near-mid", turn: 3.5, hold: [-14, 18, 26], lean: 0.8, from: near },
    { id: "near-top", turn: 4.5, hold: [-14, 18, 32], lean: 0.8, from: near },
    { id: "cabin", turn: 6.5, hold: [-44, 4, 44], lean: 0.6, from: above },
    { id: "mizzen", turn: 7.5, hold: [-37, 0, 60], lean: 1.1, from: above },
    { id: "main", turn: 8.5, hold: [-2, 0, 74], lean: 1.1, from: above },
    { id: "mizzen-sails", turn: 9.5, hold: [-34, 14, 67], lean: 1.2, from: [0, 28, 12] },
    { id: "main-sails", turn: 10.5, hold: [2, 17, 72], lean: 1.2, from: [0, 28, 12] },
  ],
};
export interface Delivery extends Load {
  /** In the claw from `picked`, home at `placed`. */
  picked: number;
  placed: number;
}
export const DELIVERIES: Delivery[] = (["right", "left"] as const).flatMap((side) =>
  LOADS[side].map(({ turn, ...load }) => { const placed = FIRST + turn * TRIP; return { ...load, side, placed, picked: placed - FETCH }; }));
const placedAt = (id: string) => DELIVERIES.find((load) => load.id === id)!.placed;
const LAST = FIRST + 10.5 * TRIP;
/** The ropes are drawn on between these times. */
export const RIGGING = [LAST + 0.5, LAST + 1.7] as const;
/** The right arm takes the finished boat away. */
const COLLECT = LAST + 3.9;
export const SHIPPED = COLLECT + 1.75;
export const LOOP = SHIPPED + 0.35;
/** The moment shown before the script runs, and to anyone who asks for less motion. */
export const STILL = LAUNCH + 1.12;
export const boatOut = (t: number) => t > FIRST - FETCH && t < SHIPPED;
/** From the throw on, the plane is nearer to us than the arms. */
export const planeInFront = (t: number) => t > LAUNCH + 0.62 && t < FLOWN + 0.2;

/** The steps, for the words beside the drawing. */
export const STEPS: { from: number; text: string }[] = [
  { from: 0, text: "One sheet of paper" },
  { from: CENTRE[0], text: "Crease the centre" },
  { from: CORNERS[0][0], text: "Corners to the centre" },
  { from: EDGES[0][0], text: "Edges to the centre" },
  { from: BODY[0], text: "Fold in half" },
  { from: WINGS[0][0], text: "Wings down" },
  { from: LAUNCH - 0.1, text: "Let it fly" },
  { from: FIRST - 0.5, text: "Lay the keel" },
  { from: placedAt("ribs-fore") - 0.5, text: "Stand the ribs" },
  { from: placedAt("near-low") - 0.4, text: "Plank the hull" },
  { from: placedAt("deck") - 0.4, text: "Fit the decks" },
  { from: placedAt("mizzen") - 0.5, text: "Step the masts" },
  { from: placedAt("fore-sails") - 0.5, text: "Hang the sails" },
  { from: RIGGING[0], text: "Tie the rigging" },
  { from: RIGGING[1] + 0.3, text: "Ready to ship" },
];
export const stepAt = (t: number) => STEPS.reduce((now, step, index) => (t >= step.from ? index : now), 0);

/* ---- Moves: either a fixed spot to pass through (or stop at), or a stretch where the hand is locked to something ---- */
interface Spot extends Hand {
  t: number;
  stop?: boolean;
}
interface Hold {
  from: number;
  to: number;
  hand: (t: number) => Hand;
}
type Move = Spot | Hold;
type State = [number, number, number, number, number];

/* Swinging round the turntable looks right in turntable terms: how far out, which way round, how high. */
const polar = (side: Side, { at, lean, open }: Hand): State => {
  const [x, y] = [at[0] - BASE[side][0], at[1] - BASE[side][1]];
  /* Both arms work in front of themselves, so angles are counted from there and never wrap. */
  let angle = Math.atan2(y, x) - Math.PI / 4;
  if (angle < -Math.PI) angle += Math.PI * 2;
  return [Math.hypot(x, y), angle, at[2], lean, open];
};
const cartesian = (side: Side, [r, a, z, lean, open]: State): Hand => ({
  at: [BASE[side][0] + r * Math.cos(a + Math.PI / 4), BASE[side][1] + r * Math.sin(a + Math.PI / 4), z], lean, open: clamp(open),
});

function track(side: Side, moves: Move[]) {
  interface Knot { t: number; state: State; speed: State | null; stop: boolean }
  const knots: Knot[] = [];
  const holds: (Hold | null)[] = [];
  for (const move of moves) {
    if ("hand" in move) {
      const speed = (t: number, by: number): State => { const [a, b] = [polar(side, move.hand(t)), polar(side, move.hand(t + by))]; return a.map((v, i) => (b[i]! - v) / by) as State; };
      knots.push({ t: move.from, state: polar(side, move.hand(move.from)), speed: speed(move.from, 1e-3), stop: false }, { t: move.to, state: polar(side, move.hand(move.to)), speed: speed(move.to, -1e-3), stop: false });
      holds.push(move, null);
    } else {
      knots.push({ t: move.t, state: polar(side, move), speed: null, stop: Boolean(move.stop) });
      holds.push(null);
    }
  }
  const slopes = knots.map((knot, i): State => {
    if (knot.speed) return knot.speed;
    const [a, b] = [knots[i - 1], knots[i + 1]];
    if (knot.stop || !a || !b) return [0, 0, 0, 0, 0];
    return knot.state.map((v, k) => {
      const [before, after] = [(v - a.state[k]!) / (knot.t - a.t), (b.state[k]! - v) / (b.t - knot.t)];
      /* Never swing past a spot and come back. */
      return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
    }) as State;
  });
  return (t: number): Hand => {
    let i = 0;
    while (i < knots.length - 2 && knots[i + 1]!.t <= t) i++;
    const held = holds[i];
    if (held && t >= held.from && t <= held.to) return held.hand(t);
    const [a, b] = [knots[i]!, knots[i + 1]!];
    const long = b.t - a.t;
    const x = clamp((t - a.t) / long);
    const [x2, x3] = [x * x, x * x * x];
    return cartesian(side, a.state.map((v, k) =>
      (2 * x3 - 3 * x2 + 1) * v + (x3 - 2 * x2 + x) * long * slopes[i]![k]! + (3 * x2 - 2 * x3) * b.state[k]! + (x3 - x2) * long * slopes[i + 1]![k]!) as State);
  };
}

/* ---- Paper ---- */
const FLOOR = 0.6;
/** Keeps a claw on a spot of the sheet, wherever the folding takes it. */
const pinch = (half: 1 | -1, spot: [number, number], from: number, to: number, lean = 0.42): Hold => ({
  from, to,
  hand: (t) => { const pose = poseAt(t); return { at: toWorld(placer(pose.place)(follow(pose, half, spot)), FLOOR), lean, open: 0.06 }; },
});
/** Runs the closed claw along a crease as it is pressed. */
const press = ([from, to]: readonly [number, number], a: [number, number], b: [number, number]): Hold => ({
  from: mix(from, to, 0.76), to: mix(from, to, 1.0),
  hand: (t) => {
    const x = soft(span(t, mix(from, to, 0.74), mix(from, to, 1.02)));
    return { at: toWorld([mix(a[0], b[0], x), mix(a[1], b[1], x), 0.4], FLOOR), lean: 0.42, open: 0 };
  },
});
const until = ([from, to]: readonly [number, number], part: number) => mix(from, to, part);
const mirrored = ([x, y, z]: Point3): Point3 => [y, x, z];
const spot = (side: Side, t: number, at: Point3, lean: number, open: number, stop = false): Spot => ({ t, at: side === "right" ? mirrored(at) : at, lean, open, stop });
/** Folded away beside its own base, clear of the plane. Given for the left arm; the right one mirrors it. */
const REST: Point3 = [-104, 104, 52];
const READY: Point3 = [-66, 40, 44];
const OUT: Point3 = [-166, 193, 58];
const S = LENGTH - 50;

const folding: Record<Side, Move[]> = {
  left: [
    { t: 0, at: [-16, 92, 9], lean: 0.6, open: 1, stop: true },
    pinch(-1, [16, LENGTH - 3], 0.36, 1.2, 0.5),
    spot("left", 1.62, READY, 0.4, 0.4),
    press(CENTRE, [0, LENGTH - 24], [0, 8]),
    spot("left", 3.3, READY, 0.4, 0.9),
    pinch(-1, [47, LENGTH - 3], CORNERS[1][0], until(CORNERS[1], 0.58)),
    press(CORNERS[1], [-6, LENGTH - 6], [-46, S + 4]),
    pinch(-1, [48.5, S - 2], EDGES[1][0], until(EDGES[1], 0.58)),
    press(EDGES[1], [-4, LENGTH - 10], [-41, LENGTH - 99]),
    pinch(-1, [37, 50], BODY[0], OPEN[0] - 0.12),
    { from: OPEN[1] - 0.05, to: LAUNCH + 0.5, hand: (t) => { const pose = poseAt(t); return { at: toWorld(placer(pose.place)([0, 50, 15]), FLOOR), lean: 0.5, open: 0.12 + 0.88 * soft(span(t, LAUNCH + 0.36, LAUNCH + 0.5)) }; } },
    { t: LAUNCH + 0.95, at: [-52, 6, 78], lean: 0.6, open: 1 },
    spot("left", LAUNCH + 1.7, REST, 0.35, 0.7, true),
  ],
  right: [
    spot("right", 0, REST, 0.35, 0.6, true),
    spot("right", 0.7, [-60, 50, 46], 0.4, 1),
    pinch(1, [48, LENGTH - 12], CENTRE[0], REOPEN[1]),
    pinch(1, [47, LENGTH - 3], CORNERS[0][0], until(CORNERS[0], 0.58)),
    press(CORNERS[0], [6, LENGTH - 6], [46, S + 4]),
    pinch(1, [48.5, S - 2], EDGES[0][0], until(EDGES[0], 0.58)),
    press(EDGES[0], [4, LENGTH - 10], [41, LENGTH - 99]),
    pinch(1, [37, 36], BODY[0], OPEN[1]),
    spot("right", LAUNCH + 0.1, [-78, 60, 50], 0.4, 0.8),
    spot("right", LAUNCH + 0.8, REST, 0.35, 0.7, true),
  ],
};

/* ---- Boat ---- */
const up = (p: Point3, by: Point3, part = 1): Point3 => [p[0] + by[0] * part, p[1] + by[1] * part, p[2] + by[2] * part];
const trips = (side: Side): Move[] => DELIVERIES.filter((load) => load.side === side).flatMap((load): Move[] => [
  spot(side, load.picked, OUT, 1.15, 0.1, true),
  { t: load.placed - 0.3, at: up(load.hold, load.from), lean: load.lean, open: 0.1 },
  { from: load.placed, to: load.placed + 0.1, hand: (t) => ({ at: load.hold, lean: load.lean, open: 0.1 + 0.5 * span(t, load.placed + 0.02, load.placed + 0.1) }) },
  { t: load.placed + 0.36, at: up(load.hold, load.from, 0.9), lean: load.lean, open: 0.95 },
]);
/* A little applause while the finished boat stands there. */
const clap = (side: Side, from: number): Move[] => [0, 1, 2, 3, 4].map((i) => spot(side, from + i * 0.2, up(REST, [0, 0, i % 2 ? 10 : 6]), 0.35, i % 2 ? 0 : 0.9, true));
const MASTHEAD: Point3 = [-2, 0, 88];
const carried = track("right", [
  { t: COLLECT, at: MASTHEAD, lean: 1.15, open: 0.1, stop: true },
  { t: COLLECT + 0.55, at: up(MASTHEAD, [0, -4, 26]), lean: 1.1, open: 0.1 },
  spot("right", SHIPPED, [-172, 205, 84], 1.2, 0.1, true),
]);
const HANDS: Record<Side, (t: number) => Hand> = {
  left: track("left", [
    ...folding.left, spot("left", DELIVERIES.find((load) => load.side === "left")!.picked - 0.75, REST, 0.35, 0.7, true), ...trips("left"),
    spot("left", LAST + 1.0, REST, 0.35, 0.8, true), ...clap("left", RIGGING[1] + 0.2),
    spot("left", LOOP - 1, REST, 0.35, 0.8, true), { t: LOOP, at: [-16, 92, 9], lean: 0.6, open: 1, stop: true },
  ]),
  right: track("right", [
    ...folding.right, spot("right", FIRST - FETCH - 0.65, REST, 0.35, 0.7, true), ...trips("right"),
    spot("right", LAST + 1.0, REST, 0.35, 0.8, true), ...clap("right", RIGGING[1] + 0.2),
    { t: COLLECT - 0.35, at: up(MASTHEAD, [6, -26, 4]), lean: 1.1, open: 1 },
    { from: COLLECT, to: SHIPPED, hand: carried },
    spot("right", LOOP, REST, 0.35, 0.6, true),
  ]),
};
export const handAt = (side: Side, t: number): Hand => HANDS[side](t);

/** How far a part still is from its place; null while it is out of sight. */
export function offsetOf(load: Delivery, t: number): Point3 | null {
  if (t < load.picked || t >= SHIPPED) return null;
  if (t >= load.placed) return [0, 0, 0];
  const { at } = handAt(load.side, t);
  return [at[0] - load.hold[0], at[1] - load.hold[1], at[2] - load.hold[2]];
}
/** Where the whole boat is while it is carried off. */
export function boatOffset(t: number): Point3 {
  if (t < COLLECT) return [0, 0, 0];
  const { at } = carried(Math.min(t, SHIPPED));
  return [at[0] - MASTHEAD[0], at[1] - MASTHEAD[1], at[2] - MASTHEAD[2]];
}
