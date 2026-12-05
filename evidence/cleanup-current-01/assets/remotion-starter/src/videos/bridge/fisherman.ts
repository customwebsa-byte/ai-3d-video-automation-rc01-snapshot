import {bodyFront, bodySide, Pen, type FrontOpts, type SideOpts, type Outfit} from "./toon";

export const FISHERMAN_OUTFIT: Outfit = {
  build: "compact",
  jacket: "#bd6844",
  pants: "#49574a",
  boots: "#4f3934",
  hat: "cap",
  cap: "#b89a57",
  buttons: "#e2b779",
  moustache: "#523a31",
  skin: "#eec095",
};
const outfit = FISHERMAN_OUTFIT;

export function drawFisherman(pen: Pen, pose: FrontOpts = {}) {
  bodyFront(pen, outfit, {mode: "stand", expr: "smile", seed: 19, ...pose});
}

/** The same outfit, head seed and thin-limb rig for a walking profile. */
export function drawFishermanSide(pen: Pen, pose: SideOpts = {}) {
  bodySide(pen, outfit, {mode: "stand", expr: "smile", seed: 19, ...pose});
}

