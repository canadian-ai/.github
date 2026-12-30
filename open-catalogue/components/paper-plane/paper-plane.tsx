import type { ReactNode } from "react";
import { PaperPlaneStage } from "./stage";
import { benchArt, HEIGHT, momentArt, WIDTH } from "./scene";
import { STEPS, STILL, stepAt } from "./timeline";
import { CaiLogo } from "@/components/component-library/starter-components/cai-logo";
import "./paper-plane.css";

/* The brand mark printed on the mat is read from the registry component, so it can never drift from it. */
const LOGO = (CaiLogo({}).props as { children: { props: { d: string } } }).children.props.d;
const BENCH = benchArt(LOGO);
const MOMENT = momentArt(STILL, "pp");
const BOX = `0 0 ${WIDTH} ${HEIGHT}`;

/**
 * The hero's paper plane. The server sends one finished picture (the plane just after it is thrown), so there is
 * something to see before any script runs and nothing moves when it does: the animation carries on from that moment.
 */
export function PaperPlane({ children }: { children?: ReactNode }) {
  return (
    <PaperPlaneStage step={STEPS[stepAt(STILL)]!.text} footer={children}>
      <svg key="bench" viewBox={BOX} width={WIDTH} height={HEIGHT} aria-hidden="true" dangerouslySetInnerHTML={{ __html: BENCH }} />
      <svg key="live" data-pp-live="" className="pp-live" viewBox={BOX} width={WIDTH} height={HEIGHT} role="img" aria-label="A sheet of paper is folded into a paper plane on a cutting mat, then flies away." dangerouslySetInnerHTML={{ __html: MOMENT }} />
    </PaperPlaneStage>
  );
}
