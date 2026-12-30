/**
 * A letter-size sheet folded into the classic dart, then flown.
 *
 * The sheet is cut along every crease a real dart has. Each piece knows which folds move it, so a pose is just the
 * angle of each fold. A fold rolls the paper over first (a curl of length `curl`) and is then pressed flat (`curl` = 0).
 *
 * Sheet coordinates: u across (0 is the centre crease), v from tail (0) to nose (LENGTH), w up off the table.
 * One unit is 1/100 of the sheet's width.
 */
import { depthOf, iso, type Flat, type Point3, type Projection } from "../iso/iso-kit";
import { SUN } from "./view";

export const HALF = 50;
export const LENGTH = (HALF * 2 * 11) / 8.5;
/** Paper thickness, a little thicker than life so stacked layers keep their order. */
const PLY = 0.22;
const STRIPS = 7;
const DEG = Math.PI / 180;

/** `fold` is the angle in radians, `curl` the length of paper still bending round the crease. */
export interface Fold {
  fold: number;
  curl: number;
}
export interface Pose {
  /** Halving the sheet once to mark the centre, then opening it again. */
  centre: Fold;
  /** Corners to the centre crease, right then left. */
  corner: [Fold, Fold];
  /** Slanted edges to the centre crease. */
  edge: [Fold, Fold];
  /** Both halves up round the centre crease: the body. */
  body: number;
  /** Wings folded down and out. */
  wing: [Fold, Fold];
  /** Creases that have been pressed and so leave a line: centre, corner, edge, wing. */
  marked: { centre: boolean };
  /** Where the whole model is. */
  place: Placement;
}
export interface Placement {
  at: Point3;
  yaw: number;
  pitch: number;
  roll: number;
}
export const FLAT: Fold = { fold: 0, curl: 0 };
export const PRESSED: Fold = { fold: Math.PI, curl: 0 };
export const HOME: Placement = { at: [0, 0, 0], yaw: 0, pitch: 0, roll: 0 };

type Pair = [number, number];
type Mark = "rim" | "centre" | "corner" | "edge" | "wing" | "";
interface Piece {
  ring: Pair[];
  marks: Mark[];
}
interface Facet extends Piece {
  side: 1 | -1;
  corner: boolean;
  edge: boolean;
  wing: boolean;
}

/* Every crease of the dart runs through the nose, at a fixed angle from the centre. */
interface Crease {
  through: Pair;
  out: Pair;
}
const nose = (angle: number): Crease => ({ through: [0, LENGTH], out: [Math.cos(angle * DEG), Math.sin(angle * DEG)] });
const CENTRE: Crease = nose(0);
const CORNER = nose(45);
const EDGE = nose(22.5);
const WING = nose(11.25);

const beyond = (p: Pair, line: Crease) => (p[0] - line.through[0]) * line.out[0] + (p[1] - line.through[1]) * line.out[1];
const mirror = (p: Pair, line: Crease): Pair => {
  const s = beyond(p, line);
  return [p[0] - 2 * s * line.out[0], p[1] - 2 * s * line.out[1]];
};

/** The part of a convex piece beyond (`keep` 1) or before (`keep` -1) a line parallel to the crease, `at` away from it. */
function cut(piece: Piece, line: Crease, at: number, keep: 1 | -1, mark: Mark): Piece | null {
  const ring: Pair[] = [];
  const marks: Mark[] = [];
  const count = piece.ring.length;
  for (let i = 0; i < count; i++) {
    const a = piece.ring[i]!;
    const b = piece.ring[(i + 1) % count]!;
    const da = (beyond(a, line) - at) * keep;
    const db = (beyond(b, line) - at) * keep;
    const inA = da > -1e-7;
    const inB = db > -1e-7;
    if (inA) {
      ring.push(a);
      marks.push(inB ? piece.marks[i]! : db < -1e-7 && da < 1e-7 ? mark : piece.marks[i]!);
    }
    if (inA !== inB && Math.abs(da) > 1e-7 && Math.abs(db) > 1e-7) {
      const t = da / (da - db);
      ring.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      marks.push(inA ? mark : piece.marks[i]!);
    }
  }
  if (ring.length < 3) return null;
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i]!;
    const [bx, by] = ring[(i + 1) % ring.length]!;
    area += ax * by - bx * ay;
  }
  return Math.abs(area) < 1e-4 ? null : { ring, marks };
}

/** The sheet cut along its first `creases` folds (0 none, 1 corners, 2 edges, 3 wings), so an uncreased sheet has no seams. */
function facetsOf(creases: number): Facet[] {
  const half: Piece = {
    ring: [[0, 0], [HALF, 0], [HALF, LENGTH], [0, LENGTH]],
    marks: ["rim", "rim", "rim", "centre"],
  };
  const out: Facet[] = [];
  for (const corner of creases > 0 ? [false, true] : [false]) {
    const a = creases > 0 ? cut(half, CORNER, 0, corner ? 1 : -1, "corner") : half;
    if (!a) continue;
    const toA = (p: Pair) => (corner ? mirror(p, CORNER) : p);
    const folded: Piece = { ring: a.ring.map(toA), marks: a.marks };
    for (const edge of creases > 1 ? [false, true] : [false]) {
      const b = creases > 1 ? cut(folded, EDGE, 0, edge ? 1 : -1, "edge") : folded;
      if (!b) continue;
      const toB = (p: Pair) => (edge ? mirror(p, EDGE) : p);
      const twice: Piece = { ring: b.ring.map(toB), marks: b.marks };
      for (const wing of creases > 2 ? [false, true] : [false]) {
        const c = creases > 2 ? cut(twice, WING, 0, wing ? 1 : -1, "wing") : twice;
        if (!c) continue;
        const ring = c.ring.map((p) => toA(toB(p)));
        for (const side of [1, -1] as const) out.push({ ring, marks: c.marks, side, corner, edge, wing });
      }
    }
  }
  return out;
}
const FACETS = [0, 1, 2, 3].map(facetsOf);

/** Roll a point round a crease: an arc of length `curl`, straight after it. `axis` is the height of the crease. */
function roll([u, v, w]: Point3, line: Crease, { fold, curl }: Fold, axis: number): Point3 {
  const s = beyond([u, v], line);
  if (fold === 0) return [u, v, w];
  let x: number;
  let z: number;
  let turn = fold;
  if (curl > 1e-3) {
    const bend = Math.min(s, curl);
    turn = (fold * bend) / curl;
    const radius = curl / fold;
    x = radius * Math.sin(turn) + (s - bend) * Math.cos(turn);
    z = radius * (1 - Math.cos(turn)) + (s - bend) * Math.sin(turn);
  } else {
    x = s * Math.cos(fold);
    z = s * Math.sin(fold);
  }
  const lift = w - axis;
  const reach = x - lift * Math.sin(turn) - s;
  return [u + line.out[0] * reach, v + line.out[1] * reach, z + lift * Math.cos(turn) + axis];
}

const strips = (piece: Piece, line: Crease, curl: number): Piece[] => {
  if (curl < 1e-3) return [piece];
  const out: Piece[] = [];
  let rest: Piece | null = piece;
  for (let i = 1; i <= STRIPS && rest; i++) {
    const at = (curl * i) / STRIPS;
    const near = cut(rest, line, at, -1, "");
    if (near) out.push(near);
    rest = cut(rest, line, at, 1, "");
  }
  if (rest) out.push(rest);
  return out;
};

export interface Shape {
  /** Corners in sheet space, after every fold but before the model is placed. */
  ring: Point3[];
  marks: Mark[];
  /** True while this piece is off the table because a flat fold is moving it. */
  lifted: boolean;
}

interface Bend {
  line: Crease;
  fold: Fold;
  axis: number;
}
/** What the pose does to one piece of a half: pressed folds already mirrored in, and the fold still turning, if any. */
function settle(pose: Pose, hand: 0 | 1, at: Pick<Facet, "corner" | "edge" | "wing">) {
  let flip = (p: Pair) => p;
  let w = 0;
  let moving: Bend | null = null;
  if (hand === 0 && pose.centre.fold > 0) moving = { line: CENTRE, fold: pose.centre, axis: PLY / 2 };
  if (at.corner && pose.corner[hand].fold > 0) {
    const fold = pose.corner[hand];
    if (fold.fold >= Math.PI && fold.curl === 0) {
      flip = (p) => mirror(p, CORNER);
      w = PLY - w;
    } else moving = { line: CORNER, fold, axis: PLY / 2 };
  }
  if (at.edge && pose.edge[hand].fold > 0) {
    const fold = pose.edge[hand];
    if (fold.fold >= Math.PI && fold.curl === 0) {
      const before = flip;
      flip = (p) => mirror(before(p), EDGE);
      w = 3 * PLY - w;
    } else moving = { line: EDGE, fold, axis: 1.5 * PLY };
  }
  if (at.wing && pose.wing[hand].fold !== 0) moving = { line: WING, fold: pose.wing[hand], axis: -PLY / 2 };
  const side = hand === 0 ? 1 : -1;
  const lift = ([u, v]: Pair): Point3 => {
    let p: Point3 = [u, v, w];
    if (moving) p = roll(p, moving.line, moving.fold, moving.axis);
    if (pose.body > 0) p = roll(p, { through: [0, 0], out: [1, 0] }, { fold: pose.body, curl: 0 }, 3.5 * PLY);
    return [p[0] * side, p[1], p[2]];
  };
  return { flip, moving, lift };
}

/** Fold the sheet to a pose. */
export function foldSheet(pose: Pose): Shape[] {
  const out: Shape[] = [];
  const begun = ([a, b]: [Fold, Fold]) => a.fold !== 0 || b.fold !== 0;
  const facets = FACETS[begun(pose.wing) ? 3 : begun(pose.edge) ? 2 : begun(pose.corner) ? 1 : 0]!;
  for (const facet of facets) {
    const { flip, moving, lift } = settle(pose, facet.side === 1 ? 0 : 1, facet);
    const piece: Piece = { ring: facet.ring.map(flip), marks: facet.marks };
    for (const part of moving ? strips(piece, moving.line, moving.fold.curl) : [piece]) {
      out.push({ ring: part.ring.map(lift), marks: part.marks, lifted: Boolean(moving) && pose.body === 0 });
    }
  }
  return out;
}

/** Where a spot on the unfolded sheet has got to. `u` is measured out from the centre crease on the right or left half. */
export function follow(pose: Pose, side: 1 | -1, spot: [number, number]): Point3 {
  const corner = beyond(spot, CORNER) > 0;
  const once = corner ? mirror(spot, CORNER) : spot;
  const edge = beyond(once, EDGE) > 0;
  const wing = beyond(edge ? mirror(once, EDGE) : once, WING) > 0;
  const { flip, lift } = settle(pose, side === 1 ? 0 : 1, { corner, edge, wing });
  return lift(flip(spot));
}

/** Put a sheet-space point where the model is: roll, pitch and yaw about its balance point, then move. */
export const BALANCE: Point3 = [0, LENGTH * 0.46, 8];
export function placer({ at, yaw, pitch, roll: bank }: Placement) {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(bank), Math.sin(bank)];
  return ([u, v, w]: Point3): Point3 => {
    const a = u - BALANCE[0];
    const b = v - BALANCE[1];
    const c = w - BALANCE[2];
    const a1 = a * cr + c * sr;
    const c1 = -a * sr + c * cr;
    const b2 = b * cp - c1 * sp;
    const c2 = b * sp + c1 * cp;
    const a3 = a1 * cy + b2 * sy;
    const b3 = -a1 * sy + b2 * cy;
    return [a3 + BALANCE[0] + at[0], b3 + BALANCE[1] + at[1], c2 + BALANCE[2] + at[2]];
  };
}

/** Sheet space to the drawing's world: the nose points away to the upper right. */
export const toWorld = ([u, v, w]: Point3, floor: number): Point3 => [u, LENGTH / 2 - v, w + floor];

export interface Drawn {
  d: string;
  /** 0 (in shade) to 1 (full light). */
  light: number;
  rim: string;
  crease: string;
}
export interface Frame {
  parts: Drawn[];
  /** Shadow on the table, the shadow a turning flap drops on the sheet under it, and the outline of that sheet. */
  ground: string;
  onSheet: string;
  sheet: string;
  /** Index in `parts` where the lifted pieces start. */
  split: number;
  height: number;
}

const n1 = (value: number) => {
  const text = (Math.round(value * 10) / 10).toString();
  return text === "-0" ? "0" : text;
};
const pathOf = (ring: Flat[]) => ring.map(([x, y], i) => `${i ? "L" : "M"}${n1(x)} ${n1(y)}`).join("") + "Z";

interface Card {
  flat: Flat[];
  box: [number, number, number, number];
  /** depth = plane[0]·x + plane[1]·y + plane[2] over the screen. Null when seen edge-on. */
  plane: Point3 | null;
  light: number;
  marks: Mark[];
}

const turnOf = (ring: Flat[]) => {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i]!;
    const [bx, by] = ring[(i + 1) % ring.length]!;
    area += ax * by - bx * ay;
  }
  return area / 2;
};

/** Middle and size of where two convex rings overlap on screen. */
function overlap(a: Flat[], b: Flat[]): { area: number; x: number; y: number } | null {
  let ring = a;
  const sign = turnOf(b) > 0 ? 1 : -1;
  for (let i = 0; i < b.length && ring.length; i++) {
    const [px, py] = b[i]!;
    const [qx, qy] = b[(i + 1) % b.length]!;
    const side = ([x, y]: Flat) => ((qx - px) * (y - py) - (qy - py) * (x - px)) * sign;
    const next: Flat[] = [];
    for (let j = 0; j < ring.length; j++) {
      const p = ring[j]!;
      const q = ring[(j + 1) % ring.length]!;
      const sp = side(p);
      const sq = side(q);
      if (sp >= 0) next.push(p);
      if (sp >= 0 !== sq >= 0) next.push([p[0] + ((q[0] - p[0]) * sp) / (sp - sq), p[1] + ((q[1] - p[1]) * sp) / (sp - sq)]);
    }
    ring = next;
  }
  if (ring.length < 3) return null;
  const area = Math.abs(turnOf(ring));
  let x = 0;
  let y = 0;
  for (const p of ring) {
    x += p[0] / ring.length;
    y += p[1] / ring.length;
  }
  return { area, x, y };
}

/** Far to near: whichever piece is further away where two overlap on screen is drawn first. */
function backToFront(cards: Card[]): number[] {
  const under = coveredBy(cards);
  const order: number[] = [];
  const state = new Uint8Array(cards.length);
  const visit = (i: number) => {
    if (state[i]) return;
    state[i] = 1;
    for (const j of under[i]!) visit(j);
    order.push(i);
  };
  for (let i = 0; i < cards.length; i++) visit(i);
  return order;
}

/** For each piece, the pieces that lie behind it somewhere on screen. */
function coveredBy(cards: Card[]): number[][] {
  const under: number[][] = cards.map(() => []);
  for (let i = 0; i < cards.length; i++) {
    const a = cards[i]!;
    if (!a.plane) continue;
    for (let j = i + 1; j < cards.length; j++) {
      const b = cards[j]!;
      if (!b.plane) continue;
      if (a.box[2] <= b.box[0] || b.box[2] <= a.box[0] || a.box[3] <= b.box[1] || b.box[3] <= a.box[1]) continue;
      const hit = overlap(a.flat, b.flat);
      if (!hit || hit.area < 0.4) continue;
      const gap = (a.plane[0] - b.plane[0]) * hit.x + (a.plane[1] - b.plane[1]) * hit.y + a.plane[2] - b.plane[2];
      if (Math.abs(gap) < 1e-3) continue;
      if (gap > 0) under[i]!.push(j);
      else under[j]!.push(i);
    }
  }
  return under;
}

/** Everything one picture needs, as finished path strings. */
export function drawPose(pose: Pose, projection: Projection, floor: number, audit?: (front: number, behind: number) => void): Frame {
  const shapes = foldSheet(pose);
  const place = placer(pose.place);
  const view: Point3 = [depthOf([1, 0, 0], projection), depthOf([0, 1, 0], projection), depthOf([0, 0, 1], projection)];
  const shown = (mark: Mark) =>
    mark === "centre" ? pose.marked.centre || pose.body > 0
    : mark !== "";
  const ground: string[] = [];
  const onSheet: string[] = [];
  let sheet = "";
  let height = 0;
  const cards: Card[] = shapes.map((shape) => {
    const world = shape.ring.map((p) => toWorld(place(p), floor));
    const flat = world.map((p) => iso(p, projection));
    let [nx, ny, nz] = [0, 0, 0];
    for (let i = 0; i < world.length; i++) {
      const p = world[i]!;
      const q = world[(i + 1) % world.length]!;
      nx += (p[1] - q[1]) * (p[2] + q[2]);
      ny += (p[2] - q[2]) * (p[0] + q[0]);
      nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const size = Math.hypot(nx, ny, nz) || 1;
    const facing = nx * view[0] + ny * view[1] + nz * view[2] < 0 ? -1 : 1;
    const lit = ((nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) / size) * facing;
    /* Paper lets a little light through, so the shaded side never goes black. */
    const light = Math.max(0, Math.min(1, 0.14 + 0.98 * Math.max(lit, 0) + 0.3 * Math.max(-lit, 0)));
    const drop = (p: Point3, z: number): Flat => {
      const t = (p[2] - z) / SUN[2];
      return iso([p[0] - SUN[0] * t, p[1] - SUN[1] * t, z], projection);
    };
    for (const p of world) height = Math.max(height, p[2] - floor);
    const cast = (z: number) => {
      const ring = world.map((p) => drop(p, z));
      return pathOf(turnOf(ring) < 0 ? ring.reverse() : ring);
    };
    ground.push(cast(floor));
    if (shape.lifted) onSheet.push(cast(floor + 3 * PLY));
    else sheet += pathOf(turnOf(flat) < 0 ? [...flat].reverse() : flat);
    let box: Card["box"] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of flat) box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
    let plane: Point3 | null = null;
    if (Math.abs(turnOf(flat)) > 0.05) {
      /* Fit depth to screen position from the widest triangle of the ring. */
      let best = 0;
      const [a] = flat;
      const da = depthOf(world[0]!, projection);
      for (let i = 1; i + 1 < flat.length; i++) {
        const b = flat[i]!;
        const c = flat[i + 1]!;
        const det = (b[0] - a![0]) * (c[1] - a![1]) - (c[0] - a![0]) * (b[1] - a![1]);
        if (Math.abs(det) <= best) continue;
        best = Math.abs(det);
        const db = depthOf(world[i]!, projection) - da;
        const dc = depthOf(world[i + 1]!, projection) - da;
        const gx = (db * (c[1] - a![1]) - dc * (b[1] - a![1])) / det;
        const gy = (dc * (b[0] - a![0]) - db * (c[0] - a![0])) / det;
        plane = [gx, gy, da - gx * a![0] - gy * a![1]];
      }
    }
    return { flat, box, plane, light, marks: shape.marks };
  });
  const lifted = shapes.some((shape) => shape.lifted);
  const order = backToFront(cards);
  if (audit) {
    const at = order.reduce<number[]>((all, index, i) => ((all[index] = i), all), []);
    coveredBy(cards).forEach((list, i) => list.forEach((j) => at[j]! > at[i]! && audit(i, j)));
  }
  /* While a flap turns over a flat sheet, the sheet comes first so the flap's shadow can lie between them. */
  if (lifted) order.sort((a, b) => Number(shapes[a]!.lifted) - Number(shapes[b]!.lifted));
  const parts = order.map((index): Drawn => {
    const { flat, light, marks } = cards[index]!;
    let rim = "";
    let crease = "";
    for (let i = 0; i < flat.length; i++) {
      const mark = marks[i]!;
      if (!mark) continue;
      const a = flat[i]!;
      const b = flat[(i + 1) % flat.length]!;
      const line = `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`;
      if (mark === "rim") rim += line;
      else if (shown(mark)) crease += line;
    }
    return { d: pathOf(flat), light, rim, crease };
  });
  return {
    parts,
    ground: ground.join(""),
    onSheet: onSheet.join(""),
    sheet: pose.body > 0 ? "" : sheet,
    split: lifted ? order.findIndex((index) => shapes[index]!.lifted) : parts.length,
    height,
  };
}
