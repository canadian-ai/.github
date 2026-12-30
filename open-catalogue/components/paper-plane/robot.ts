/**
 * The two arms: a servo-kit design with punched metal brackets, black servos and tubes, a turntable on suction feet and
 * a geared claw. Every flat part is drawn once in its own plane, and a pose only re-aims it with a matrix.
 */
import { extrude, iso, ring, type Plane, type Point3, type SolidPaths } from "../iso/iso-kit";
import { VIEW } from "./view";

export type Side = "left" | "right";
/** Where the turntables stand, outside the mat on both sides. */
export const BASE: Record<Side, Plane> = { left: [-117, 56], right: [56, -117] };
const GROUND = -4.5;
const DECK = 12;
const SHOULDER = 27;
const UPPER = 74;
const FORE = 72;
/** Wrist joint to the closed tips of the claw. */
export const CLAW = 42;

/** What a hand is doing: where its tips are, how far it leans out from straight down, how far it is open (0 to 1). */
export interface Hand {
  at: Point3;
  lean: number;
  open: number;
}

const [O, EX, EY, EZ] = (() => {
  const o = iso([0, 0, 0], VIEW);
  const axis = (p: Point3) => { const q = iso(p, VIEW); return [q[0] - o[0], q[1] - o[1]] as const; };
  return [o, axis([1, 0, 0]), axis([0, 1, 0]), axis([0, 0, 1])] as const;
})();
const PIXELS = Math.hypot(EX[0], EY[0]);
const LOOK: Point3 = (() => {
  const a = ((VIEW.azimuth ?? 45) * Math.PI) / 180;
  const e = ((VIEW.elevation ?? 30) * Math.PI) / 180;
  return [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)];
})();
const facing = (v: Point3) => v[0] * LOOK[0] + v[1] * LOOK[1] + v[2] * LOOK[2];
const flat = (v: Point3) => [v[0] * EX[0] + v[1] * EY[0] + v[2] * EZ[0], v[0] * EX[1] + v[1] * EY[1] + v[2] * EZ[1]] as const;
const add = (p: Point3, ...moves: [Point3, number][]): Point3 => moves.reduce<Point3>((q, [v, by]) => [q[0] + v[0] * by, q[1] + v[1] * by, q[2] + v[2] * by], p);
const f3 = (v: number) => +v.toFixed(3);
/**
 * A flat part's place on screen. Seen exactly edge-on it would squash to nothing, and its outline, which keeps its width
 * on screen, would then measure thousands of pixels in the part's own units: browsers set aside a layer that size and
 * freeze. So a part never gets thinner than `THIN`, which is still only a line.
 */
const THIN = 0.08;
const place = (p: readonly [number, number], [a, b]: readonly [number, number], [c, d]: readonly [number, number]) => {
  const turn = Math.atan2(2 * (a * c + b * d), a * a + b * b - c * c - d * d) / 2;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  /* The long way across the part on screen, and how thick it is the short way. */
  const long = [a * cos + c * sin, b * cos + d * sin] as const;
  const length = Math.hypot(...long) || 1;
  const [nx, ny] = [-long[1] / length, long[0] / length];
  const thick = (c * cos - a * sin) * nx + (d * cos - b * sin) * ny;
  const more = Math.abs(thick) < THIN ? (thick < 0 ? -THIN : THIN) - thick : 0;
  return `matrix(${f3(a - more * nx * sin)} ${f3(b - more * ny * sin)} ${f3(c + more * nx * cos)} ${f3(d + more * ny * cos)} ${(O[0] + p[0]).toFixed(1)} ${(O[1] + p[1]).toFixed(1)})`;
};
/** Lays a drawing in the plane through `p` spanned by `x` and `y`. */
const plane = (p: Point3, x: Point3, y: Point3) => place(flat(p), flat(x), flat(y));
/** A round bar seen side-on: `r` thick whichever way it points. */
const bar = (p: Point3, along: Point3, r: number) => {
  const [a, b] = [flat(p), flat(along)];
  const size = Math.hypot(b[0], b[1]) || 1;
  const by = (r * PIXELS) / size;
  return place(a, b, [-b[1] * by, b[0] * by]);
};

/* ---- The drawings, each in its own plane ---- */
const dot = (x: number, y: number, r: number, kind: string) => `<circle class="${kind}" cx="${f3(x)}" cy="${f3(y)}" r="${r}"/>`;
const hub = (x: number, y: number) =>
  dot(x, y, 1.9, "arm-hole") + dot(x, y, 1.2, "arm-screw") +
  [0, 1, 2, 3, 4, 5].map((i) => dot(x + 4.6 * Math.cos((i * Math.PI) / 3), y + 4.6 * Math.sin((i * Math.PI) / 3), i % 2 ? 0.75 : 0.95, i % 2 ? "arm-hole" : "arm-screw")).join("");
/** A bracket cheek: round about the joint at 0, square where it meets the web at `end`. */
const cheek = (end: number, r: number) => {
  const s = Math.sign(end);
  return `M0 ${-r}L${end - s * 5} ${-r}L${end} ${-r + 2.4}L${end} ${r - 2.4}L${end - s * 5} ${r}L0 ${r}A${r} ${r} 0 0 ${s > 0 ? 1 : 0} 0 ${-r}Z`;
};
const box = (w: number, h: number, kind: string, extra = "") => `<rect class="${kind}" x="${-w}" y="${-h}" width="${w * 2}" height="${h * 2}" rx=".8"/>${extra}`;
const cheekFace = (end: number, r: number) => {
  const s = Math.sign(end);
  return `<path class="arm-metal" d="${cheek(end, r)}"/><path class="arm-shine" d="M0 ${-r + 1.1}L${end - s * 5.4} ${-r + 1.1}"/>${hub(0, 0)}${dot(end - s * 4, 4.2, 0.8, "arm-hole")}${dot(end - s * 4, -4.2, 0.8, "arm-hole")}${dot(end - s * 9.5, 0, 1.3, "arm-hole")}`;
};
const tube = (from: number, to: number) => `<path class="arm-tube" d="M${from} -1H${to}V1H${from}Z"/><path class="arm-glint" d="M${from + 1} -.45H${to - 1}"/>`;
const gear = (() => {
  let d = "";
  const teeth = 14;
  for (let i = 0; i < teeth * 2; i++) {
    for (const [r, at] of i % 2 ? [[4.2, 0.2], [4.2, 0.8]] as const : [[5.1, 0.2], [5.1, 0.8]] as const) {
      const a = ((i + at) / (teeth * 2)) * Math.PI * 2;
      d += `${d ? "L" : "M"}${f3(r * Math.cos(a))} ${f3(r * Math.sin(a))}`;
    }
  }
  return d + "Z";
})();
const strut = (length: number, r: number) => `M0 ${-r}H${length}A${r} ${r} 0 0 1 ${length} ${r}H0A${r} ${r} 0 0 1 0 ${-r}Z`;

/* The claw, tips along +x. Its links stay parallel, so the fingers never turn. */
const PIVOT = [13.6, 4.3] as const;
const INNER = [18.8, 2] as const;
const LINK = 10.6;
const swing = (open: number) => (12 + 46 * open) * (Math.PI / 180);
const fingerAt = (open: number) => { const a = swing(open); return [LINK * Math.cos(a), LINK * Math.sin(a)] as const; };
const REACH = PIVOT[0] + LINK * Math.cos(swing(0));
const TIP = CLAW - REACH;
const DROP = PIVOT[1] + LINK * Math.sin(swing(0)) - 0.5;
const [GX, GY] = [INNER[0] - PIVOT[0], INNER[1] - PIVOT[1]];
const FINGER = `M-1.2 1.1L-.2 1.8L${GX + 1.2} ${GY + 1.9}L${TIP - 5} ${-DROP + 2.1}L${TIP - 5} ${-DROP - 0.1}L${GX - 0.4} ${GY - 1.8}L-1.3 -1.3Z`;
const PAD = `M${TIP - 6.4} ${-DROP + 2.5}L${TIP - 1.2} ${-DROP + 2}A1.5 1.5 0 0 0 ${TIP - 0.4} ${-DROP - 0.5}L${TIP - 6.2} ${-DROP - 0.5}Z`;
const turned = (open: number, up: number) => `rotate(${((swing(open) * 180) / Math.PI * up).toFixed(1)})`;
const moved = (open: number) => { const [x, y] = fingerAt(open); return `translate(${x.toFixed(2)} ${y.toFixed(2)})`; };
const claw = (open: number) => {
  const half = (up: number) => `<g transform="scale(1 ${up})"><g transform="translate(${INNER[0]} ${INNER[1]})"><path data-turn="1" transform="${turned(open, 1)}" class="arm-claw" d="${strut(LINK, 1.15)}"/></g>
<g transform="translate(${PIVOT[0]} ${PIVOT[1]})"><g data-shift="" transform="${moved(open)}"><path class="arm-claw" d="${FINGER}"/><path class="arm-rubber" d="${PAD}"/>${dot(0, 0, 0.7, "arm-screw")}${dot(GX, GY, 0.7, "arm-screw")}</g></g></g>`;
  const geared = (up: number) => `<g transform="scale(1 ${up}) translate(${PIVOT[0]} ${PIVOT[1]})"><g data-turn="1" transform="${turned(open, 1)}"><path class="arm-claw" d="${strut(LINK, 1.55)}"/><path class="arm-gear" d="${gear}"/>${dot(LINK, 0, 0.75, "arm-screw")}</g>${dot(0, 0, 1.25, "arm-screw")}</g>`;
  return `<path class="arm-claw" d="M6 -5L11.4 -7.6L20 -3.8L20.8 0L20 3.8L11.4 7.6L6 5Z"/>${half(1)}${half(-1)}${geared(1)}${geared(-1)}`.replace(/\n/g, "");
};

type Name = keyof typeof ART;
const ART = {
  /* Servo standing on the turntable. */
  motorEnd: box(6, 8, "arm-black arm-end"), motorTop: box(9, 6, "arm-black arm-top"), motorSide: box(9, 8, "arm-black", `<path class="arm-glint" d="M-7 -5.6H7"/>`),
  /* Upper arm. */
  a1: `<path class="arm-inside" d="${cheek(23, 8)}"/>`, a2: `<path class="arm-inside" d="${cheek(-26, 8)}"/>`,
  web1: box(8.6, 5.8, "arm-metal arm-web", dot(-5.6, 3.4, 0.7, "arm-hole") + dot(5.6, 3.4, 0.7, "arm-hole")), tube1: tube(22, 50), web2: box(8.6, 5.8, "arm-metal arm-web"),
  edge1: `<path class="arm-side" d="${cheek(23, 8)}"/>`, face1: cheekFace(23, 8), edge2: `<path class="arm-side" d="${cheek(-26, 8)}"/>`, face2: cheekFace(-26, 8),
  /* Forearm. */
  servoEnd: box(6, 5.6, "arm-black arm-end"), servoTop: box(11, 6, "arm-black arm-top"), servoSide: box(11, 5.6, "arm-black", `<path class="arm-glint" d="M-9 -3.6H9"/>${dot(9, 3.4, 0.6, "arm-screw")}${dot(9, -3.4, 0.6, "arm-screw")}`),
  tube2: tube(17, 47), web3: box(7.4, 5, "arm-metal arm-web"), a3: `<path class="arm-inside" d="${cheek(-26, 7)}"/>`, edge3: `<path class="arm-side" d="${cheek(-26, 7)}"/>`, face3: cheekFace(-26, 7),
  /* Hand. */
  wristEnd: box(5, 4.6, "arm-black arm-end"), wristTop: box(6.5, 5, "arm-black arm-top"), wristSide: box(6.5, 4.6, "arm-black"), claw: "",
};

interface Aim {
  order: Name[];
  matrix: Record<Name, string>;
  /** Joints for the shadow, and for the checks. */
  joints: Point3[];
  /** How much of the arm's full stretch the pose needs; over 1 is out of reach. */
  stretch: number;
}

/** Solve the arm for a hand, elbow up. */
export function aim(side: Side, { at, lean }: Hand): Aim {
  const [bx, by] = BASE[side];
  const away = Math.atan2(at[1] - by, at[0] - bx);
  const d: Point3 = [Math.cos(away), Math.sin(away), 0];
  const n: Point3 = [-d[1], d[0], 0];
  const inPlane = (angle: number): Point3 => [d[0] * Math.cos(angle), d[1] * Math.cos(angle), Math.sin(angle)];
  const tool = lean - Math.PI / 2;
  const t = inPlane(tool);
  const shoulder: Point3 = [bx, by, SHOULDER];
  const wrist = add(at, [t, -CLAW]);
  const [run, rise] = [(wrist[0] - bx) * d[0] + (wrist[1] - by) * d[1], wrist[2] - SHOULDER];
  const span = Math.hypot(run, rise);
  const used = Math.max(Math.abs(UPPER - FORE) + 1, Math.min(UPPER + FORE - 0.3, span));
  const first = Math.atan2(rise, run) + Math.acos((UPPER * UPPER + used * used - FORE * FORE) / (2 * UPPER * used));
  const a = inPlane(first);
  const elbow = add(shoulder, [a, UPPER]);
  const reach = Math.atan2(rise * (used / span) - UPPER * Math.sin(first), run * (used / span) - UPPER * Math.cos(first));
  const c = inPlane(reach);
  const hand = add(elbow, [c, FORE]);
  const up = (angle: number) => inPlane(angle + Math.PI / 2);
  const [b, e, g] = [up(first), up(reach), up(tool)];
  const s = facing(n) >= 0 ? 1 : -1;
  const m = {} as Record<Name, string>;
  /* A box shows the three faces that look this way. */
  const block = (names: [Name, Name, Name], centre: Point3, x: Point3, y: Point3, size: [number, number, number]) => {
    m[names[0]] = plane(add(centre, [x, size[0] * (facing(x) >= 0 ? 1 : -1)]), n, y);
    m[names[1]] = plane(add(centre, [y, size[1] * (facing(y) >= 0 ? 1 : -1)]), x, n);
    m[names[2]] = plane(add(centre, [n, size[2] * s]), x, y);
  };
  block(["motorEnd", "motorTop", "motorSide"], [bx, by, SHOULDER - 5], d, [0, 0, 1], [9, 8, 6]);
  m.a1 = plane(add(shoulder, [n, -8 * s]), a, b);
  m.a2 = plane(add(elbow, [n, -8 * s]), a, b);
  m.web1 = plane(add(shoulder, [a, 23]), n, b);
  m.web2 = plane(add(shoulder, [a, UPPER - 26]), n, b);
  m.tube1 = bar(shoulder, a, 4.4);
  m.edge1 = plane(add(shoulder, [n, 7.6 * s]), a, b);
  m.face1 = plane(add(shoulder, [n, 8.8 * s]), a, b);
  m.edge2 = plane(add(elbow, [n, 7.6 * s]), a, b);
  m.face2 = plane(add(elbow, [n, 8.8 * s]), a, b);
  block(["servoEnd", "servoTop", "servoSide"], add(elbow, [c, 6]), c, e, [11, 5.6, 6]);
  m.tube2 = bar(elbow, c, 3.9);
  m.web3 = plane(add(hand, [c, -26]), n, e);
  m.a3 = plane(add(hand, [n, -6.8 * s]), c, e);
  m.edge3 = plane(add(hand, [n, 6.4 * s]), c, e);
  m.face3 = plane(add(hand, [n, 7.4 * s]), c, e);
  block(["wristEnd", "wristTop", "wristSide"], add(hand, [t, 1]), t, g, [6.5, 4.6, 5]);
  /* The claw turns on its servo so its flat side always faces us. */
  const cross: Point3 = [t[1] * LOOK[2] - t[2] * LOOK[1], t[2] * LOOK[0] - t[0] * LOOK[2], t[0] * LOOK[1] - t[1] * LOOK[0]];
  const size = Math.hypot(...cross) || 1;
  m.claw = plane(hand, t, [cross[0] / size, cross[1] / size, cross[2] / size]);

  const run1: Name[] = ["web1", "tube1", "web2"];
  const run2: Name[] = ["servoEnd", "servoTop", "servoSide", "tube2", "web3"];
  if (facing(a) < 0) run1.reverse();
  if (facing(c) < 0) run2.splice(0, 5, "web3", "tube2", "servoEnd", "servoTop", "servoSide");
  const grip: Name[] = ["wristEnd", "wristTop", "wristSide"];
  if (facing(t) < 0) grip.unshift("claw"); else grip.push("claw");
  const lower = facing(c) + facing(t) > 0 ? [...run2, "a3" as const, ...grip] : ["a3" as const, ...grip, ...run2];
  const wristCheek: Name[] = ["edge3", "face3"];
  const upperFirst = facing(a) + facing(c) > 0;
  const top: Name[] = ["motorEnd", "motorTop", "motorSide"];
  const order: Name[] = upperFirst
    ? ["a1", "a2", ...top, ...run1, "edge1", "face1", ...lower, ...wristCheek, "edge2", "face2"]
    : ["a1", ...lower, ...wristCheek, "a2", ...run2.filter((name) => name.startsWith("servo")), ...top, ...run1, "edge1", "face1", "edge2", "face2"].filter((name, i, all) => all.lastIndexOf(name) === i) as Name[];
  return { order, matrix: m, joints: [shoulder, elbow, hand, at], stretch: span / (UPPER + FORE) };
}

/** An arm as markup, in the order and with the names `ArmPainter` keeps up to date. */
export function armArt(side: Side, hand: Hand) {
  const { order, matrix } = aim(side, hand);
  return order.map((name) => `<g data-arm="${name}" transform="${matrix[name]}">${name === "claw" ? claw(hand.open) : ART[name]}</g>`).join("");
}

/** Re-aims the markup of `armArt`. */
export class ArmPainter {
  private parts = {} as Record<Name, Element>;
  private last = {} as Record<Name, string>;
  private order: string;
  private turns: Element[];
  private shifts: Element[];
  private open = -1;
  constructor(private root: Element, private side: Side) {
    const names: string[] = [];
    for (const part of root.querySelectorAll("[data-arm]")) {
      const name = part.getAttribute("data-arm") as Name;
      this.parts[name] = part;
      names.push(name);
    }
    this.order = names.join();
    this.turns = [...root.querySelectorAll("[data-turn]")];
    this.shifts = [...root.querySelectorAll("[data-shift]")];
  }
  draw(hand: Hand): Aim {
    const pose = aim(this.side, hand);
    for (const name of pose.order) {
      if (this.last[name] === pose.matrix[name]) continue;
      this.parts[name].setAttribute("transform", (this.last[name] = pose.matrix[name]));
    }
    const order = pose.order.join();
    if (order !== this.order) {
      this.order = order;
      this.root.append(...pose.order.map((name) => this.parts[name]));
    }
    const open = Math.round(hand.open * 50) / 50;
    if (open !== this.open) {
      this.open = open;
      for (const part of this.turns) part.setAttribute("transform", turned(open, 1));
      for (const part of this.shifts) part.setAttribute("transform", moved(open));
    }
    return pose;
  }
}

/* ---- The stand: suction feet, a slotted plate, four posts and an octagonal turntable. It never moves. ---- */
const solid = ({ fill, top, outline }: SolidPaths, side: string, face: string) => `<path class="${side}" d="${fill}"/><path class="${face}" d="${top}"/><path class="arm-line" d="${outline}"/>`;
export function standArt(side: Side) {
  const [x, y] = BASE[side];
  const at = (points: Plane[]) => points.map(([a, b]): Plane => [x + a, y + b]);
  const corners: Plane[] = [[-17, -17], [17, -17], [-17, 17], [17, 17]];
  const plate = at([[-20, -13], [-13, -20], [13, -20], [20, -13], [20, 13], [13, 20], [-13, 20], [-20, 13]]);
  const eight = at(Array.from({ length: 8 }, (_, i): Plane => [18.5 * Math.cos(((i + 0.5) * Math.PI) / 4), 18.5 * Math.sin(((i + 0.5) * Math.PI) / 4)]));
  const round = (a: number, b: number, r: number, z: number, kind: string) => `<path class="${kind}" d="${ring(x + a, y + b, r, z, VIEW, 24)}"/>`;
  const slot = (a: number, b: number, w: number, d: number) => {
    const [p, q, r, s] = at([[a - w, b - d], [a + w, b - d], [a + w, b + d], [a - w, b + d]]).map(([u, v]) => iso([u, v, 1], VIEW).map((c) => c.toFixed(1)).join(" "));
    return `<path class="arm-hole" d="M${p}L${q}L${r}L${s}Z"/>`;
  };
  return [
    corners.map(([a, b]) => round(a, b, 7.2, GROUND, "arm-cup") + round(a, b, 3.4, GROUND + 2.4, "arm-cup")).join(""),
    solid(extrude(plate, -1, 2, VIEW, { bevel: 0.3 }), "arm-side", "arm-metal"),
    slot(0, 17, 9, 0.7), slot(17, 0, 0.7, 9), corners.map(([a, b]) => round(a * 0.93, b * 0.93, 1.5, 1.2, "arm-screw")).join(""),
    ...([[-11, -11], [11, -11], [-11, 11], [11, 11]] as Plane[]).map(([a, b]) => solid(extrude(at([[a - 1.2, b - 1.2], [a + 1.2, b - 1.2], [a + 1.2, b + 1.2], [a - 1.2, b + 1.2]]), 1, DECK - 3, VIEW, {}), "arm-post", "arm-post")),
    solid(extrude(eight, DECK - 2, 2.4, VIEW, { bevel: 0.3 }), "arm-side", "arm-metal"),
    round(0, 0, 13, DECK + 0.4, "arm-groove"),
    [0, 1, 2, 3].map((i) => round(15.2 * Math.cos((i * Math.PI) / 2), 15.2 * Math.sin((i * Math.PI) / 2), 1, DECK + 0.4, "arm-screw")).join(""),
  ].join("");
}
/** Fills shared by both arms. */
export const ARM_DEFS = `<linearGradient id="pp-tube" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="arm-stop-a"/><stop offset=".35" class="arm-stop-b"/><stop offset="1" class="arm-stop-a"/></linearGradient>`;
