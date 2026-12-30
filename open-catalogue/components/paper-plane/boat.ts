/**
 * The three-masted model ship, as a kit: every part is drawn where it ends up, so the arms can carry it there with
 * nothing but a slide of the finished drawing.
 *
 * x runs along the ship (bow at +x), y across it (+y is the side we see), z up from the mat.
 */
import { depthOf, iso, type Flat, type Point3 } from "../iso/iso-kit";
import { SUN, VIEW } from "./view";

export interface Part {
  id: string;
  art: () => string;
  /** Outline of its shadow on the mat. */
  shade: () => string;
}

type Stops = readonly (readonly [number, number, number])[];
const RAMPS = {
  plank: [[124, 168, 151], [209, 242, 232], [255, 255, 255]],
  green: [[5, 74, 45], [15, 123, 78], [48, 128, 95]],
  inside: [[80, 133, 111], [140, 184, 167], [209, 242, 232]],
  deck: [[164, 171, 168], [231, 232, 232], [255, 255, 255]],
  sail: [[164, 196, 184], [226, 243, 236], [255, 255, 255]],
  spar: [[29, 32, 31], [56, 59, 58], [110, 115, 113]],
} satisfies Record<string, Stops>;
type Stuff = keyof typeof RAMPS;
const paint = (stuff: Stuff, light: number) => {
  const [a, b, c] = RAMPS[stuff] as unknown as [number[], number[], number[]];
  const [from, to, t] = light < 0.5 ? [a, b, light * 2] : [b, c, light * 2 - 1];
  return `rgb(${from.map((v, i) => Math.round(v + (to[i]! - v) * Math.min(1, Math.max(0, t)))).join(",")})`;
};
const GLOW: Point3 = (() => { const v: Point3 = [-0.12, 0.62, 0.72]; const n = Math.hypot(...v); return [v[0] / n, v[1] / n, v[2] / n]; })();
const f1 = (v: number) => { const text = (Math.round(v * 10) / 10).toString(); return text === "-0" ? "0" : text; };
const trail = (points: Flat[], closed = true) => points.map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join("") + (closed ? "Z" : "");
const flat = (p: Point3) => iso(p, VIEW);
const line = (points: Point3[], kind: string) => `<path class="${kind}" d="${trail(points.map(flat), false)}"/>`;
/** Where a point's shadow falls on the mat. */
const drop = ([x, y, z]: Point3) => flat([x - (SUN[0] / SUN[2]) * z, y - (SUN[1] / SUN[2]) * z, 0]);
const shadow = (points: Point3[]) => {
  const ring = points.map(drop);
  let area = 0;
  ring.forEach(([x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]!; area += x * v - u * y; });
  return trail(area < 0 ? ring.reverse() : ring);
};
/** A flat face, lit by the way it points. */
function face(points: Point3[], stuff: Stuff, base = 0.24, edge?: string) {
  const [a, b, c] = points as [Point3, Point3, Point3];
  const d = points[points.length - 1]!;
  const u: Point3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const v: Point3 = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
  const n: Point3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const size = (Math.hypot(...n) || 1) * (depthOf(n, VIEW) < 0 ? -1 : 1);
  const lit = (n[0] * GLOW[0] + n[1] * GLOW[1] + n[2] * GLOW[2]) / size;
  const color = paint(stuff, base + 0.7 * lit);
  return `<path d="${trail(points.map(flat))}" fill="${color}" stroke="${edge ?? color}"/>`;
}
/** A round spar between two points, `r` thick at each end. */
function spar(a: Point3, b: Point3, ra: number, rb: number, stuff: Stuff = "spar") {
  const [p, q] = [flat(a), flat(b)];
  const size = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const [nx, ny] = [-(q[1] - p[1]) / size, (q[0] - p[0]) / size];
  const k = VIEW.scale * Math.sqrt(1.6);
  const strip = (from: number, to: number, light: number) => {
    const at = ([x, y]: Flat, r: number, f: number): Flat => [x + nx * r * k * f, y + ny * r * k * f];
    return `<path d="${trail([at(p, ra, from), at(q, rb, from), at(q, rb, to), at(p, ra, to)])}" fill="${paint(stuff, light)}"/>`;
  };
  return strip(-1, 1, 0.15) + strip(-0.1, 0.65, 0.9);
}

/* ---- Hull shape: `t` from stern to bow, `h` from keel to rail ---- */
const LENGTH = 112;
const KEEL = 9;
const rail = (t: number) => 23 + 10 * Math.pow(Math.abs(t - 0.46) * 2, 2.2) * (t < 0.46 ? 1.35 : 0.85);
const beam = (t: number, h: number) => {
  const waist = Math.pow(Math.sin(Math.PI * Math.min(0.5, 0.2 + 0.6 * t)), 0.8);
  const bow = t > 0.55 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.55) / 0.45, 2.3))) : 1;
  return 18.5 * waist * bow * Math.pow(h, 0.42) * (1 - 0.12 * h * h);
};
const skin = (t: number, h: number, side: number): Point3 => [
  -60 + LENGTH * t + (t > 0.8 ? (t - 0.8) * 42 * h : 0) - (t < 0.1 ? (0.1 - t) * 42 * h : 0), side * beam(t, h), KEEL + rail(t) * h,
];
const COLUMNS = 16;
const ROWS = 9;
const SEAM = "rgba(5,74,45,.28)";
function shell(side: 1 | -1, from: number, to: number) {
  let art = "";
  for (let j = from; j < to; j++) for (let i = 0; i < COLUMNS; i++) {
    const [t0, t1, h0, h1] = [i / COLUMNS, (i + 1) / COLUMNS, j / ROWS, (j + 1) / ROWS];
    const green = j < 3 || j === 6 || j === 8;
    art += face([skin(t0, h0, side), skin(t1, h0, side), skin(t1, h1, side), skin(t0, h1, side)], side < 0 ? "inside" : green ? "green" : "plank", side < 0 ? 0.12 : green ? 0.3 : 0.34, side < 0 || green ? undefined : SEAM);
  }
  const long = Array.from({ length: COLUMNS + 1 }, (_, i) => i / COLUMNS);
  for (let j = from; j <= to; j++) if (side > 0 || j === ROWS) art += line(long.map((t) => skin(t, j / ROWS, side)), "boat-seam");
  if (side < 0) art += face([skin(0, from / ROWS, -1), skin(0, from / ROWS, 1), skin(0, to / ROWS, 1), skin(0, to / ROWS, -1)], "inside", 0.05);
  return art;
}
const ports = () => [0.2, 0.32, 0.44, 0.56, 0.68].map((t) => {
  const [h0, h1] = [4.1 / ROWS, 5.5 / ROWS];
  return `${face([skin(t, h0, 1), skin(t + 0.045, h0, 1), skin(t + 0.045, h1, 1), skin(t, h1, 1)], "green", -0.4)}${line([skin(t - 0.004, h1 + 0.02, 1), skin(t + 0.049, h1 + 0.02, 1)], "boat-lid")}`;
}).join("");
const waterline = Array.from({ length: 21 }, (_, i) => i / 20);
const hullShade = (h: number) => shadow([...waterline.map((t) => skin(t, h, 1)), ...[...waterline].reverse().map((t) => skin(t, h, -1))]);

const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, stuff: Stuff, base = 0.24) =>
  face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], stuff, base) + face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], stuff, base) + face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], stuff, base);

/* ---- Ribs: flat frames that stand across the keel ---- */
const RIBS = [0.07, 0.17, 0.28, 0.39, 0.5, 0.61, 0.72, 0.82, 0.91];
const steps = Array.from({ length: 9 }, (_, j) => j / 8);
function rib(t: number) {
  const x = skin(t, 0.5, 1)[0];
  const outer = (h: number, side: number): Point3 => { const p = skin(t, h, side); return [x, p[1] * 0.97, p[2]]; };
  const inner = (h: number, side: number): Point3 => { const p = skin(t, h, side); return [x, Math.sign(side) * Math.max(0, beam(t, h) - 3), Math.max(p[2], KEEL + 4.5 * (1 - h))]; };
  const back = [...steps].reverse();
  const ring = [...back.map((h) => outer(h, -1)), ...steps.slice(1).map((h) => outer(h, 1)), ...back.map((h) => inner(h, 1)), ...steps.slice(1).map((h) => inner(h, -1))];
  const edge = steps.slice(1).map((h, j) => face([outer(steps[j]!, 1), outer(h, 1), [x - 2.4, outer(h, 1)[1], outer(h, 1)[2]], [x - 2.4, outer(steps[j]!, 1)[1], outer(steps[j]!, 1)[2]]], "plank", 0.3)).join("");
  return `${edge}<path class="boat-rib" d="${trail(ring.map(flat))}"/>`;
}

/* ---- Decks ---- */
function deck(from: number, to: number, h: number) {
  let art = "";
  const n = 10;
  const at = (t: number, f: number): Point3 => { const p = skin(t, h, 1); return [p[0], p[1] * 0.97 * f, p[2]]; };
  const along = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  for (let i = 0; i < n; i++) art += face([at(along[i]!, -1), at(along[i + 1]!, -1), at(along[i + 1]!, 1), at(along[i]!, 1)], "deck", 0.2);
  for (let f = -0.8; f < 0.9; f += 0.2) art += line(along.map((t) => at(t, f)), "boat-seam");
  return art;
}
const deckAt = (t: number, h: number) => skin(t, h, 1)[2];
const wall = (t: number, low: number, high: number) => {
  const [p, q] = [skin(t, low, 1), skin(t, high, 1)];
  const x = q[0];
  const y = q[1] * 0.96;
  const pane = (a: number) => `<path class="boat-pane" d="${trail(([[x, a - 1.6, p[2] + 1.6], [x, a + 1.6, p[2] + 1.6], [x, a + 1.6, q[2] - 1.4], [x, a - 1.6, q[2] - 1.4]] as Point3[]).map(flat))}"/>`;
  return face([[x, -y, p[2]], [x, y, p[2]], [x, y, q[2]], [x, -y, q[2]]], "plank", 0.2) + [-10, -5, 0, 5, 10].map(pane).join("");
};
const WAIST = 0.72;
const posts = (from: number, to: number, h: number, side: number) => {
  const list = Array.from({ length: 7 }, (_, i) => from + ((to - from) * i) / 6);
  const top = (t: number): Point3 => { const p = skin(t, h, side); return [p[0], p[1] * 0.93, p[2] + 4.4]; };
  return list.map((t) => { const p = top(t); return line([p, [p[0], p[1], p[2] - 4.4]], "boat-post"); }).join("") + line(list.map(top), "boat-rail");
};

/* ---- Masts and sails ---- */
interface Mast {
  x: number;
  foot: number;
  top: number;
  /** Each sail: top and bottom height, half width at the head and at the foot. */
  sails: [number, number, number, number][];
}
const MIZZEN: Mast = { x: -37, foot: 32, top: 98, sails: [[66, 45, 14, 16], [89, 69, 10.5, 13.5]] };
const MAIN: Mast = { x: -2, foot: 26, top: 128, sails: [[70, 42, 19, 21], [97, 73, 15, 18.5], [117, 100, 10.5, 14]] };
const FORE: Mast = { x: 32, foot: 27, top: 110, sails: [[63, 41, 16, 17.5], [86, 66, 13, 15.6], [102, 89, 9, 12]] };
const mast = ({ x, foot, top, sails }: Mast) =>
  spar([x, 0, foot], [x, 0, top], 1.5, 0.7) +
  slab(x - 2.6, x + 2.6, -3.4, 3.4, sails[0]![0] + 1.8, sails[0]![0] + 2.8, "green", 0.3) +
  sails.map(([head, , half]) => spar([x + 1.8, -half - 2.5, head], [x + 1.8, half + 2.5, head], 0.85, 0.85)).join("");
const flag = ({ x, top }: Mast) => `<path class="boat-flag" d="${trail(([[x, 0, top], [x + 4, 1.5, top - 0.6], [x + 9, 0, top - 2], [x + 14, 1.4, top - 2.4], [x + 9, 0, top - 4], [x + 4, 1.5, top - 4], [x, 0, top - 4.4]] as Point3[]).map(flat))}"/>`;
function sails({ x, sails: all }: Mast, mark = "") {
  const [across, down] = [8, 5];
  return all.map(([head, bottom, w0, w1], index) => {
    const at = (i: number, j: number): Point3 => {
      const a = (i / across) * 2 - 1;
      const b = j / down;
      const belly = (head - bottom) * 0.36 * (1 - a * a * 0.8) * Math.sin(Math.PI * Math.min(1, 0.1 + b * 0.84));
      return [x + 2.8 + belly, a * (w0 + (w1 - w0) * b), head - 0.6 + (bottom - head) * b + 2.4 * (1 - a * a) * b];
    };
    let art = "";
    for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) art += face([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], "sail", 0.42);
    for (let i = 2; i < across; i += 2) art += line(Array.from({ length: down + 1 }, (_, j) => at(i, j)), "boat-stitch");
    const edge = [...Array.from({ length: across + 1 }, (_, i) => at(i, 0)), ...Array.from({ length: down }, (_, j) => at(across, j + 1)), ...Array.from({ length: across }, (_, i) => at(across - 1 - i, down)), ...Array.from({ length: down - 1 }, (_, j) => at(0, down - 1 - j))];
    art += `<path class="boat-hem" d="${trail(edge.map(flat))}"/>`;
    if (mark && index === 1) {
      const c = at(across / 2, down * 0.5);
      const size = 14;
      const [o, r, d] = [flat([c[0], c[1] + size / 2, c[2] + size / 2]), flat([c[0], c[1] - size / 2, c[2] + size / 2]), flat([c[0], c[1] + size / 2, c[2] - size / 2])];
      const m = (v: number) => (v / 1080).toFixed(5);
      art += `<path class="boat-mark" transform="matrix(${m(r[0] - o[0])} ${m(r[1] - o[1])} ${m(d[0] - o[0])} ${m(d[1] - o[1])} ${f1(o[0])} ${f1(o[1])})" d="${mark}"/>`;
    }
    return art;
  }).join("");
}
const sailShade = ({ x, sails: all }: Mast) => all.map(([head, bottom, w0, w1]) => shadow([[x + 3, -w0, head], [x + 3, w0, head], [x + 5, w1, bottom], [x + 5, -w1, bottom]])).join("");
const TIP: Point3 = [86, 0, 51];
const jib = (a: Point3, b: Point3, c: Point3) => {
  const bend = (p: Point3, q: Point3, by: number): Point3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + by, (p[2] + q[2]) / 2];
  return face([a, b, bend(b, c, 3), c, bend(c, a, 2)], "sail", 0.5) + `<path class="boat-hem" d="${trail([a, b, bend(b, c, 3), c, bend(c, a, 2)].map(flat))}"/>`;
};
const JIBS: [Point3, Point3, Point3][] = [[[64, 0, 46], [36, 0, 88], [41, 3, 47]], [[82, 0, 50.5], [36, 0, 104], [56, 3, 51]]];

/* ---- Rigging, drawn on at the end ---- */
const rope = (points: Point3[]) => `<path class="boat-rope" pathLength="1" d="${trail(points.map(flat), false)}"/>`;
const shrouds = ({ x, sails: [first] }: Mast, side: number) => {
  const head: Point3 = [x, 0, first![0] + 2];
  const foot = (k: number): Point3 => { const t = (x - 6 + k * 4 + 60) / LENGTH; const p = skin(t, 1, side); return [p[0], p[1], p[2]]; };
  const at = (k: number, f: number): Point3 => { const p = foot(k); return [p[0] + (head[0] - p[0]) * f, p[1] * (1 - f), p[2] + (head[2] - p[2]) * f]; };
  return [0, 1, 2, 3].map((k) => rope([at(k, 0), at(k, 1)])).join("") + [0.16, 0.32, 0.48, 0.64].map((f) => rope([0, 1, 2, 3].map((k) => at(k, f)))).join("");
};
const top = (m: Mast, z = m.top - 3): Point3 => [m.x, 0, z];
const stays = [[TIP, top(FORE)], [[70, 0, 47.5], top(FORE, 84)], [top(FORE), top(MAIN)], [top(MAIN), top(MIZZEN)], [top(MIZZEN), [-64, 0, 45]]] as Point3[][];

const bar = (a: Point3, b: Point3, r: number) => shadow([[a[0], a[1] - r, a[2]], [b[0], b[1] - r, b[2]], [b[0], b[1] + r, b[2]], [a[0], a[1] + r, a[2]]]);
/** The parts from back to front, which is the order they are drawn in whatever order they arrive. */
export function kit(mark: string): Part[] {
  const ribs = (list: number[]) => list.map(rib).join("");
  const ribShade = (list: number[]) => list.map((t) => shadow([skin(t, 1, -1), skin(t, 0, 1), skin(t, 1, 1), skin(t, 1, -1)])).join("");
  const spine: Point3[] = [[skin(0, 1, 1)[0], 0, skin(0, 1, 1)[2]], [skin(0, 0, 1)[0], 0, KEEL], [skin(1, 0, 1)[0], 0, KEEL], ...steps.slice(1).map((h): Point3 => [skin(1, h, 1)[0], 0, skin(1, h, 1)[2]])];
  return [
    { id: "stand", art: () => slab(-42, 34, -10, 10, 0, 2.4, "spar", 0.3) + slab(-29, -25, -8, 8, 2.4, 11, "spar", 0.3) + slab(17, 21, -8, 8, 2.4, 11, "spar", 0.3), shade: () => shadow([[-42, -10, 1], [34, -10, 1], [34, 10, 1], [-42, 10, 1]]) },
    { id: "far-low", art: () => shell(-1, 0, 3), shade: () => "" },
    { id: "far-mid", art: () => shell(-1, 3, 6), shade: () => "" },
    { id: "far-top", art: () => shell(-1, 6, 9), shade: () => "" },
    { id: "keel", art: () => spine.slice(1).map((p, i) => spar(spine[i]!, p, 1.5, 1.5, "green")).join(""), shade: () => bar([-60, 0, 9], [54, 0, 9], 1.5) },
    { id: "ribs-aft", art: () => ribs(RIBS.slice(0, 3)), shade: () => ribShade(RIBS.slice(0, 3)) },
    { id: "ribs-mid", art: () => ribs(RIBS.slice(3, 6)), shade: () => ribShade(RIBS.slice(3, 6)) },
    { id: "ribs-fore", art: () => ribs(RIBS.slice(6)), shade: () => ribShade(RIBS.slice(6)) },
    { id: "deck", art: () => deck(0.2, 0.86, WAIST) + slab(8, 18, -5, 5, deckAt(0.63, WAIST), deckAt(0.63, WAIST) + 2, "green", 0.3) + slab(-22, -15, -4, 4, deckAt(0.36, WAIST), deckAt(0.36, WAIST) + 2, "green", 0.3), shade: () => "" },
    { id: "cabin", art: () => wall(0.27, WAIST, 0.97) + deck(0.01, 0.27, 0.97) + posts(0.02, 0.26, 0.97, -1), shade: () => "" },
    { id: "mizzen", art: () => mast(MIZZEN) + flag(MIZZEN), shade: () => bar([-37, 0, 30], [-37, 0, 98], 1.2) },
    { id: "mizzen-sails", art: () => sails(MIZZEN), shade: () => sailShade(MIZZEN) },
    { id: "main", art: () => mast(MAIN) + flag(MAIN), shade: () => bar([-2, 0, 30], [-2, 0, 128], 1.2) },
    { id: "main-sails", art: () => sails(MAIN, mark), shade: () => sailShade(MAIN) },
    { id: "fore", art: () => mast(FORE) + flag(FORE), shade: () => bar([32, 0, 30], [32, 0, 110], 1.2) },
    { id: "fore-sails", art: () => sails(FORE), shade: () => sailShade(FORE) },
    { id: "near-low", art: () => shell(1, 0, 3), shade: () => hullShade(0.35) },
    { id: "near-mid", art: () => shell(1, 3, 6) + ports(), shade: () => hullShade(0.7) },
    { id: "near-top", art: () => shell(1, 6, 9), shade: () => hullShade(1) },
    { id: "bow", art: () => deck(0.8, 1, 0.97) + spar([48, 0, 41], TIP, 1.5, 0.8) + posts(0.02, 0.26, 0.97, 1), shade: () => bar([50, 0, 42], TIP, 1.2) },
    { id: "jibs", art: () => JIBS.map((points) => jib(...points)).join(""), shade: () => JIBS.map(shadow).join("") },
  ];
}
/** Ropes behind the sails and in front of them. */
export const ropes = () => ({
  far: [MIZZEN, MAIN, FORE].map((m) => shrouds(m, -1)).join(""),
  near: [MIZZEN, MAIN, FORE].map((m) => shrouds(m, 1)).join("") + stays.map((points) => rope(points)).join(""),
});
