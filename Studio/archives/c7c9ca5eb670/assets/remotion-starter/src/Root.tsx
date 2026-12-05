import {Composition} from "remotion";
import {BridgeShort, BRIDGE_FRAMES} from "./videos/bridge/Bridge";
import {FPS} from "./videos/bridge/story";

export const Root = () => (
  <Composition
    id="BridgeShort"
    component={BridgeShort}
    durationInFrames={BRIDGE_FRAMES}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
