/** The bench the sheet is folded on, and the strings and DOM writes that draw a moment of the loop. */
import { extrude, haloOf, iso, lineOnTop, planOutline, ring, slabOf, solidSvg, topTicks, type Plane, type Projection } from "../iso/iso-kit";
import { drawPose, LENGTH, type Drawn, type Frame } from "./model";
import { poseAt, toolAt, toolOnTop, type Tool } from "./timeline";

export const WIDTH = 640;
export const HEIGHT = 500;
const VIEW: Projection = { origin: [320, 306], scale: 1.7, azimuth: 45, elevation: 40 };
const MAT = { x: -92, y: -88, w: 184, d: 176, r: 7 };
const FRAME = { x: -84, y: -80, w: 168, d: 160, r: 0 };
const RULER = { x: -83, y: -76, w: 15, d: 152, r: 1.4 };
/** The sheet rests this far above the mat, so its shadow and the mat never fight. */
const FLOOR = 0.25;
export const MAT_TOP = planOutline(MAT, 0, VIEW);

/** Maps a flat mark (0 to `size`) onto the mat, reading along its front edge. */
function onMat(x: number, y: number, size: number, box: number) {
  const o = iso([x, y, 0], VIEW);
  const r = iso([x + size, y, 0], VIEW);
  const d = iso([x, y + size, 0], VIEW);
  const f = (v: number) => (v / box).toFixed(5);
  return `matrix(${f(r[0] - o[0])} ${f(r[1] - o[1])} ${f(d[0] - o[0])} ${f(d[1] - o[1])} ${o[0].toFixed(1)} ${o[1].toFixed(1)})`;
}

/** Everything that never moves, as SVG markup. `logo` is the brand mark's path in a 1080 box. */
export function benchArt(logo: string) {
  let grid = "";
  const [x0, x1, y0, y1] = [FRAME.x, FRAME.x + FRAME.w, FRAME.y, FRAME.y + FRAME.d];
  for (let x = x0 + 8; x < x1; x += 8) grid += lineOnTop([x, y0], [x, y1], 0, VIEW);
  for (let y = y0 + 8; y < y1; y += 8) grid += lineOnTop([x0, y], [x1, y], 0, VIEW);
  const guides = lineOnTop([-80, y1], [80, y0], 0, VIEW) + lineOnTop([80, y1], [-80, y0], 0, VIEW);
  const front = topTicks(x0, x1, 1.6, 5, y1, 0, [1.8, 3.4], VIEW);
  const side = topTicks(y0, y1, 1.6, 5, x1, 0, [1.8, 3.4], VIEW, "y");
  const inner = topTicks(RULER.y + 6, RULER.y + RULER.d - 4, 1.6, 5, RULER.x + RULER.w, 1.2, [-2.2, -4.4], VIEW, "y");
  const outer = topTicks(RULER.y + 6, RULER.y + RULER.d - 4, 2.4, 4, RULER.x, 1.2, [1.8, 3.4], VIEW, "y");
  const screws = [ring(RULER.x + RULER.w / 2, RULER.y + RULER.d - 7, 2.1, 1.2, VIEW, 20), ring(-76 + 152, -72, 2.6, 0, VIEW, 20)];
  return [
    `<filter id="pp-soft" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="11"/></filter><path class="pp-halo" filter="url(#pp-soft)" d="${haloOf(MAT, -10, 5, VIEW)}"/>`,
    `<g class="pp-mat">${solidSvg(slabOf(MAT, -4.5, 4.5, VIEW, 8, 0.9), { tone: "mid" })}`,
    `<path class="pp-grid" d="${grid}"/><path class="pp-grid pp-guide" d="${guides}"/>`,
    `<path class="pp-mark" d="${planOutline(FRAME, 0, VIEW)}"/><path class="pp-mark" d="${front.major}${side.major}"/><path class="pp-mark pp-minor" d="${front.minor}${side.minor}"/>`,
    `<path class="pp-logo" transform="${onMat(61, 56, 17, 1080)}" d="${logo}"/></g>`,
    `<path class="pp-cast" d="${slabOf({ ...RULER, x: RULER.x + 1.4, y: RULER.y - 0.8 }, 0, 0.2, VIEW, 3).fill}"/>`,
    `<g class="pp-steel">${solidSvg(slabOf(RULER, 0, 1.2, VIEW, 3, 0.3), { tone: "mid", crease: "none" })}`,
    `<path class="pp-ink" d="${inner.major}${outer.major}"/><path class="pp-ink pp-minor" d="${inner.minor}${outer.minor}"/><path class="pp-hole" d="${screws[0]}"/></g>`,
  ].join("");
}

/* The bone folder: a blunt tip that widens to a rounded handle. */
const FOLDER: Plane[] = (() => {
  const near: Plane[] = [];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    near.push([1.5 - 1.5 * Math.cos(a), 1.5 * Math.sin(a)]);
  }
  near.push([12, 3.1], [26, 3.9]);
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    near.push([42 + 4 * Math.sin(a), 4.1 * Math.cos(a)]);
  }
  return [...near, ...near.slice(0, -1).reverse().map(([a, b]): Plane => [a, -b])].filter((p, i, all) => i === 0 || Math.hypot(p[0] - all[i - 1]![0], p[1] - all[i - 1]![1]) > 1e-3);
})();
function folderAt({ tip, angle, lift }: Tool, resting: boolean) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const plan = FOLDER.map(([a, b]): Plane => [tip[0] + a * c - b * s, LENGTH / 2 - (tip[1] + a * s + b * c)]);
  const z = resting ? 0 : 1.1 + lift;
  const solid = extrude(plan, z, 1.7, VIEW, { bevel: 0.5 });
  const spread = lift * 0.55;
  const shadow = plan.map(([x, y]) => iso([x + 1 + spread, y - 0.6 - spread * 0.5, resting ? 0 : 0.9], VIEW)).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") + "Z";
  return { solid, shadow };
}
const folderSvg = (t: number) => {
  const { solid, shadow } = folderAt(toolAt(t), !toolOnTop(t));
  return `<path class="pp-cast" d="${shadow}"/><path class="pp-tool-side" d="${solid.fill}"/><path class="pp-tool-top" d="${solid.top}"/><path class="pp-tool-edge" d="${solid.outline}${solid.bevel ?? ""}"/>`;
};

/* Paper in light and shade: brand mint to white. */
const RAMP = (() => {
  const stops = [[0, 128, 172, 155], [0.35, 178, 212, 199], [0.7, 226, 243, 236], [1, 255, 255, 255]] as const;
  return Array.from({ length: 65 }, (_, i) => {
    const t = i / 64;
    const k = Math.max(1, stops.findIndex((stop) => stop[0] >= t));
    const [a, b] = [stops[k - 1]!, stops[k]!];
    const x = (t - a[0]) / (b[0] - a[0]);
    return `rgb(${[1, 2, 3].map((c) => Math.round(a[c]! + (b[c]! - a[c]!) * x)).join(",")})`;
  });
})();
const paper = (light: number) => RAMP[Math.round(light * 64)]!;

const partSvg = (part: Drawn) => {
  const color = paper(part.light);
  return `<path d="${part.d}" fill="${color}" stroke="${color}"/><path class="pp-crease" d="${part.crease}"/><path class="pp-rim" d="${part.rim}"/>`;
};
export const frameAt = (t: number, audit?: Parameters<typeof drawPose>[3]): Frame => drawPose(poseAt(t), VIEW, FLOOR, audit);
/* The higher the plane, the wider and fainter its shadow. */
const shade = (height: number) => {
  const up = Math.min(1, Math.max(0, height - 26) / 90);
  return { soft: (2 + 9 * up).toFixed(1), strength: (0.3 - 0.17 * up).toFixed(3) };
};

/** One moment as markup, in the layer order `Painter` keeps up to date. */
export function momentArt(t: number, id: string) {
  const frame = frameAt(t);
  const { soft, strength } = shade(frame.height);
  const above = toolOnTop(t);
  return [
    `<clipPath id="${id}-mat"><path d="${MAT_TOP}"/></clipPath><clipPath id="${id}-sheet"><path data-pp="sheet" d="${frame.sheet}"/></clipPath>`,
    `<g clip-path="url(#${id}-mat)"><g data-pp="wide" class="pp-shadow" opacity="${strength}" stroke-width="${soft}"><path d="${frame.ground}"/></g><g data-pp="core" class="pp-shadow" opacity="${strength}"><path d="${frame.ground}"/></g></g>`,
    `<g data-pp="low">${above ? "" : folderSvg(t)}</g>`,
    `<g data-pp="under" class="pp-paper">${frame.parts.slice(0, frame.split).map(partSvg).join("")}</g>`,
    `<g clip-path="url(#${id}-sheet)"><path data-pp="drop" class="pp-drop" d="${frame.onSheet}"/></g>`,
    `<g data-pp="over" class="pp-paper">${frame.parts.slice(frame.split).map(partSvg).join("")}</g>`,
    `<g data-pp="high">${above ? folderSvg(t) : ""}</g>`,
  ].join("");
}

const NS = "http://www.w3.org/2000/svg";
/** A row of paths that is rewritten in place; only attributes that changed are touched. */
class Row {
  private paths: SVGPathElement[] = [];
  private last: Record<string, string>[] = [];
  private used = 0;
  constructor(private group: Element) {
    group.replaceChildren();
  }
  begin() {
    this.used = 0;
  }
  add(values: Record<string, string>) {
    const i = this.used++;
    let path = this.paths[i];
    if (!path) {
      path = document.createElementNS(NS, "path");
      this.group.append(path);
      this.paths.push(path);
      this.last.push({});
    }
    const last = this.last[i]!;
    for (const key in values) {
      if (last[key] === values[key]) continue;
      path.setAttribute(key, values[key]!);
      last[key] = values[key]!;
    }
  }
  end() {
    for (let i = this.used; i < this.paths.length; i++) {
      if (this.last[i]!.d === "") continue;
      this.paths[i]!.setAttribute("d", "");
      this.last[i]!.d = "";
    }
  }
}

/** Takes over the markup of `momentArt` and redraws it at any time of the loop. */
export class Painter {
  private at = (name: string) => this.root.querySelector(`[data-pp="${name}"]`)!;
  private sheet: Element;
  private drop: Element;
  private wide: Element;
  private core: Element;
  private rows: Record<"low" | "under" | "over" | "high", Row>;
  constructor(private root: SVGElement) {
    this.sheet = this.at("sheet");
    this.drop = this.at("drop");
    this.wide = this.at("wide");
    this.core = this.at("core");
    this.rows = { low: new Row(this.at("low")), under: new Row(this.at("under")), over: new Row(this.at("over")), high: new Row(this.at("high")) };
  }
  draw(t: number) {
    const frame = frameAt(t);
    const { soft, strength } = shade(frame.height);
    this.sheet.setAttribute("d", frame.sheet);
    this.drop.setAttribute("d", frame.onSheet);
    this.wide.setAttribute("opacity", strength);
    this.wide.setAttribute("stroke-width", soft);
    this.core.setAttribute("opacity", strength);
    this.wide.firstElementChild!.setAttribute("d", frame.ground);
    this.core.firstElementChild!.setAttribute("d", frame.ground);
    const { low, under, over, high } = this.rows;
    for (const row of [low, under, over, high]) row.begin();
    frame.parts.forEach((part, index) => {
      const row = index < frame.split ? under : over;
      const color = paper(part.light);
      row.add({ class: "", d: part.d, fill: color, stroke: color });
      if (part.crease) row.add({ class: "pp-crease", d: part.crease, fill: "none", stroke: "" });
      if (part.rim) row.add({ class: "pp-rim", d: part.rim, fill: "none", stroke: "" });
    });
    const top = toolOnTop(t);
    const { solid, shadow } = folderAt(toolAt(t), !top);
    const tool = top ? high : low;
    tool.add({ class: "pp-cast", d: shadow });
    tool.add({ class: "pp-tool-side", d: solid.fill });
    tool.add({ class: "pp-tool-top", d: solid.top });
    tool.add({ class: "pp-tool-edge", d: solid.outline + (solid.bevel ?? "") });
    for (const row of [low, under, over, high]) row.end();
  }
}
