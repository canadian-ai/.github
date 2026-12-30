import type { ReactNode } from "react";
import { PaperPlaneStage } from "./stage";
import { benchArt, LAYERS, momentArt, paperLevel } from "./scene";
import { STEPS, STILL, stepAt } from "./crew";
import { HEIGHT, WIDTH } from "./view";
import { CaiLogo } from "@/components/component-library/starter-components/cai-logo";
import "./paper-plane.css";

/* The brand mark on the mat and the sail is read from the registry component, so it can never drift from it. */
const LOGO = (CaiLogo({}).props as { children: { props: { d: string } } }).children.props.d;
const BENCH = benchArt(LOGO);
const MOMENT = momentArt(STILL, "pp");
const BOX = `0 0 ${WIDTH} ${HEIGHT}`;

/**
 * The hero's bench: two arms fold a paper plane and throw it, then build a model ship. The server sends one finished
 * picture (the plane just after it is thrown), so there is something to see before any script runs and nothing moves
 * when it does: the animation carries on from that moment.
 */
export function PaperPlane({ children }: { children?: ReactNode }) {
  return (
    <PaperPlaneStage step={STEPS[stepAt(STILL)]!.text} mark={LOGO} footer={children}>
      <svg viewBox={BOX} width={WIDTH} height={HEIGHT} aria-hidden="true" dangerouslySetInnerHTML={{ __html: BENCH }} />
      <div data-pp-live="" className="pp-live" role="img" aria-label="Two small robotic arms fold a sheet of paper into a plane and throw it, then build a three-masted model ship.">
        {LAYERS.map((layer) => (
          <svg key={layer} data-layer={layer} className="pp-layer" viewBox={BOX} width={WIDTH} height={HEIGHT} style={layer === "paper" ? { zIndex: paperLevel(STILL) } : undefined} dangerouslySetInnerHTML={{ __html: MOMENT[layer] }} />
        ))}
      </div>
    </PaperPlaneStage>
  );
}
