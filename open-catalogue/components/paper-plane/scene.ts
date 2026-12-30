/** The bench everything happens on, and the strings and DOM writes that draw a moment of the loop. */
import { haloOf, iso, lineOnTop, planOutline, ring, slabOf, solidSvg, topTicks, type Point3 } from "../iso/iso-kit";
import { kit, ropes, type Part } from "./boat";
import { boatOffset, boatOut, DELIVERIES, handAt, offsetOf, planeInFront, RIGGING } from "./crew";
import { drawPose, type Drawn, type Frame } from "./model";
import { aim, ARM_DEFS, BASE, armArt, ArmPainter, standArt } from "./robot";
import { FLOWN, poseAt, soft, span } from "./timeline";
import { HEIGHT, SUN, VIEW, WIDTH } from "./view";

const MAT = { x: -92, y: -88, w: 184, d: 176, r: 7 };
const FRAME = { x: -84, y: -80, w: 168, d: 160, r: 0 };
const RULER = { x: -83, y: -76, w: 15, d: 152, r: 1.4 };
/** The sheet rests this far above the mat, so its shadow and the mat never fight. */
const FLOOR = 0.25;
const MAT_TOP = planOutline(MAT, 0, VIEW);
const FEET = [BASE.left, BASE.right].map(([x, y]) => haloOf({ x: x - 22, y: y - 22, w: 44, d: 44, r: 12 }, -8, 0, VIEW)).join("");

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
    `<defs>${ARM_DEFS}</defs><filter id="pp-soft" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="11"/></filter><path class="pp-halo" filter="url(#pp-soft)" d="${haloOf(MAT, -10, 5, VIEW)}"/>`,
    `<g class="pp-mat">${solidSvg(slabOf(MAT, -4.5, 4.5, VIEW, 8, 0.9), { tone: "mid" })}`,
    `<path class="pp-grid" d="${grid}"/><path class="pp-grid pp-guide" d="${guides}"/>`,
    `<path class="pp-mark" d="${planOutline(FRAME, 0, VIEW)}"/><path class="pp-mark" d="${front.major}${side.major}"/><path class="pp-mark pp-minor" d="${front.minor}${side.minor}"/>`,
    `<path class="pp-logo" transform="${onMat(61, 56, 17, 1080)}" d="${logo}"/></g>`,
    `<path class="pp-cast" d="${slabOf({ ...RULER, x: RULER.x + 1.4, y: RULER.y - 0.8 }, 0, 0.2, VIEW, 3).fill}"/>`,
    `<g class="pp-steel">${solidSvg(slabOf(RULER, 0, 1.2, VIEW, 3, 0.3), { tone: "mid", crease: "none" })}`,
    `<path class="pp-ink" d="${inner.major}${outer.major}"/><path class="pp-ink pp-minor" d="${inner.minor}${outer.minor}"/><path class="pp-hole" d="${screws[0]}"/></g>`,
    `<path class="pp-halo pp-foot" filter="url(#pp-soft)" d="${FEET}"/>${standArt("left")}${standArt("right")}`,
  ].join("");
}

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

/* The arms' shadow is one soft line through their joints. */
const armShade = (t: number) => (["left", "right"] as const).map((side) => aim(side, handAt(side, t)).joints
  .map(([x, y, z], i) => { const [u, v] = iso([x - (SUN[0] / SUN[2]) * z, y - (SUN[1] / SUN[2]) * z, 0], VIEW); return `${i ? "L" : "M"}${u.toFixed(1)} ${v.toFixed(1)}`; }).join("")).join("");
const NOTHING: Frame = { parts: [], ground: "", onSheet: "", sheet: "", split: 0, height: 0 };
const paperAt = (t: number) => (t < FLOWN ? frameAt(t) : NOTHING);

export const LAYERS = ["ground", "paper", "right", "boat", "left"] as const;
export type Layer = (typeof LAYERS)[number];
/** One moment as markup, layer by layer, in the shape `Painter` keeps up to date. The boat is only ever drawn live. */
export function momentArt(t: number, id: string): Record<Layer, string> {
  const frame = paperAt(t);
  const { soft: blur, strength } = shade(frame.height);
  const arms = armShade(t);
  return {
    ground: `<clipPath id="${id}-mat"><path d="${MAT_TOP}"/></clipPath><g clip-path="url(#${id}-mat)"><path data-pp="arms" class="pp-reach" d="${arms}"/><g data-pp="boat" class="pp-shadow" opacity=".3"></g><g data-pp="wide" class="pp-shadow" opacity="${strength}" stroke-width="${blur}"><path d="${frame.ground}"/></g><g data-pp="core" class="pp-shadow" opacity="${strength}"><path d="${frame.ground}"/></g></g>`,
    paper: `<clipPath id="${id}-sheet"><path data-pp="sheet" d="${frame.sheet}"/></clipPath><g data-pp="under" class="pp-paper">${frame.parts.slice(0, frame.split).map(partSvg).join("")}</g><g clip-path="url(#${id}-sheet)"><path data-pp="reach" class="pp-reach" d="${arms}"/><path data-pp="drop" class="pp-drop" d="${frame.onSheet}"/></g><g data-pp="over" class="pp-paper">${frame.parts.slice(frame.split).map(partSvg).join("")}</g>`,
    right: armArt("right", handAt("right", t)),
    boat: "",
    left: armArt("left", handAt("left", t)),
  };
}
/** The plane passes in front of the arms once it is thrown; until then the arms work over it. */
export const paperLevel = (t: number) => (planeInFront(t) ? "1" : "0");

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

/* A slide in space is a slide on screen; its shadow slides along the mat. */
const onScreen = (by: Point3) => { const [a, b] = [iso(by, VIEW), iso([0, 0, 0], VIEW)]; return [a[0] - b[0], a[1] - b[1]] as const; };
const slide = (by: Point3) => { const [x, y] = onScreen(by); return `translate(${x.toFixed(1)} ${y.toFixed(1)})`; };
const slideShade = ([x, y, z]: Point3) => slide([x - (SUN[0] / SUN[2]) * z, y - (SUN[1] / SUN[2]) * z, 0]);

/** Puts the boat's parts where the arms have got to with them. Each is drawn the first time it is picked up. */
class Boat {
  private parts: { part: Part; load: (typeof DELIVERIES)[number]; art: SVGGElement; shade: SVGPathElement; at: string; drawn: boolean; front: boolean }[];
  private ropes: SVGPathElement[] = [];
  private lines: SVGGElement[];
  private whole = document.createElementNS(NS, "g");
  private last = "";
  private tied = -1;
  private out: boolean | null = null;
  constructor(private layer: SVGElement, private shades: SVGElement, mark: string) {
    const group = () => document.createElementNS(NS, "g");
    this.whole.setAttribute("class", "boat");
    this.lines = [group(), group()];
    this.parts = kit(mark).map((part) => {
      const [art, shade] = [group(), document.createElementNS(NS, "path")];
      art.style.display = shade.style.display = "none";
      return { part, load: DELIVERIES.find((load) => load.id === part.id)!, art, shade, at: "", drawn: false, front: false };
    });
    this.whole.append(this.lines[0]!, ...this.parts.map(({ art }) => art), this.lines[1]!);
    layer.replaceChildren(this.whole);
    shades.replaceChildren(...this.parts.map(({ shade }) => shade));
  }
  draw(t: number) {
    const out = boatOut(t);
    if (out !== this.out) {
      this.out = out;
      this.layer.style.opacity = this.shades.style.opacity = out ? "" : "0";
    }
    let cleared = 0;
    for (const [i, piece] of this.parts.entries()) {
      const offset = offsetOf(piece.load, t);
      /* Once the boat is out of sight its parts are put away a few per frame. */
      if (!out && !offset && piece.at && ++cleared > 2) continue;
      /* The left arm brings its parts round the near side of the boat, so they pass in front until they hover in place. */
      const front = piece.load.side === "left" && t >= piece.load.picked && t < piece.load.placed - 0.3;
      if (front !== piece.front) {
        piece.front = front;
        this.whole.insertBefore(piece.art, front ? null : this.parts[i + 1]?.art ?? this.lines[1]!);
      }
      const at = offset ? slide(offset) : "";
      if (at === piece.at) continue;
      if (offset && !piece.drawn) {
        piece.drawn = true;
        piece.art.innerHTML = piece.part.art();
        piece.shade.setAttribute("d", piece.part.shade());
      }
      if (!offset || !piece.at) piece.art.style.display = piece.shade.style.display = offset ? "" : "none";
      piece.at = at;
      if (!offset) continue;
      piece.art.setAttribute("transform", at);
      piece.shade.setAttribute("transform", slideShade(offset));
    }
    if (!out) return;
    /* The finished boat leaves as one picture: moving the layer costs nothing, repainting 900 paths a frame stalls. */
    const offset = boatOffset(t);
    const [x, y] = onScreen(offset);
    const moved = `translate(${((x / WIDTH) * 100).toFixed(3)}%, ${((y / HEIGHT) * 100).toFixed(3)}%)`;
    if (moved !== this.last) {
      this.last = moved;
      this.layer.style.transform = moved;
      this.shades.setAttribute("transform", slideShade(offset));
    }
    const tied = span(t, ...RIGGING);
    if (tied === this.tied) return;
    this.tied = tied;
    if (tied && !this.ropes.length) {
      const { far, near } = ropes();
      this.lines[0]!.innerHTML = far;
      this.lines[1]!.innerHTML = near;
      this.ropes = this.lines.flatMap((group) => [...group.querySelectorAll("path")]);
    }
    this.ropes.forEach((rope, i) => {
      const start = (i / this.ropes.length) * 0.6;
      rope.style.strokeDashoffset = (1 - soft(span(tied, start, start + 0.4))).toFixed(3);
      rope.style.display = tied > start ? "" : "none";
    });
  }
}

/** Takes over the markup of `momentArt` and redraws it at any time of the loop. */
export class Painter {
  private paper: SVGElement;
  private sheet: Element;
  private drop: Element;
  private wide: Element;
  private core: Element;
  private shades: Element[];
  private rows: Record<"under" | "over", Row>;
  private arms: [ArmPainter, ArmPainter];
  private boat: Boat;
  private blank = false;
  /** `mark` is the brand mark's path, for the sail. */
  constructor(root: Element, mark: string) {
    const layer = (name: Layer) => root.querySelector<SVGElement>(`[data-layer="${name}"]`)!;
    const at = (name: string) => root.querySelector<SVGElement>(`[data-pp="${name}"]`)!;
    this.paper = layer("paper");
    this.sheet = at("sheet");
    this.drop = at("drop");
    this.wide = at("wide");
    this.core = at("core");
    this.shades = [at("arms"), at("reach")];
    this.rows = { under: new Row(at("under")), over: new Row(at("over")) };
    this.arms = [new ArmPainter(layer("left"), "left"), new ArmPainter(layer("right"), "right")];
    this.boat = new Boat(layer("boat"), at("boat"), mark);
  }
  draw(t: number) {
    this.arms[0].draw(handAt("left", t));
    this.arms[1].draw(handAt("right", t));
    const reach = armShade(t);
    for (const path of this.shades) path.setAttribute("d", reach);
    this.boat.draw(t);
    const level = paperLevel(t);
    if (this.paper.style.zIndex !== level) this.paper.style.zIndex = level;
    if (t >= FLOWN && this.blank) return;
    this.blank = t >= FLOWN;
    const frame = paperAt(t);
    const { soft: blur, strength } = shade(frame.height);
    this.sheet.setAttribute("d", frame.sheet);
    this.drop.setAttribute("d", frame.onSheet);
    this.wide.setAttribute("opacity", strength);
    this.wide.setAttribute("stroke-width", blur);
    this.core.setAttribute("opacity", strength);
    this.wide.firstElementChild!.setAttribute("d", frame.ground);
    this.core.firstElementChild!.setAttribute("d", frame.ground);
    const { under, over } = this.rows;
    under.begin();
    over.begin();
    frame.parts.forEach((part, index) => {
      const row = index < frame.split ? under : over;
      const color = paper(part.light);
      row.add({ class: "", d: part.d, fill: color, stroke: color });
      if (part.crease) row.add({ class: "pp-crease", d: part.crease, fill: "none", stroke: "" });
      if (part.rim) row.add({ class: "pp-rim", d: part.rim, fill: "none", stroke: "" });
    });
    under.end();
    over.end();
  }
}
