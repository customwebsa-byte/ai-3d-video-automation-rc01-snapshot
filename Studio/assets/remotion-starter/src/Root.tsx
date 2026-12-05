import {Composition,getInputProps} from "remotion";
import {BridgeShort, BRIDGE_FRAMES} from "./videos/bridge/Bridge";
import {FPS} from "./videos/bridge/story";
import episode from './episode.json';
import {DirectedEpisode,type EpisodePacket} from './studio/DirectedEpisode';

export const Root = () => {
  const input=getInputProps();
  const isProduction=(episode as {productionProfile?:string}).productionProfile==="story-short-v1";
  const packet=(input.plan ? input : episode.packet) as unknown as EpisodePacket;
  if(!/^[A-Za-z0-9-]+$/.test(episode.id)||packet.plan.total!==packet.timing.total||packet.plan.fps!==packet.timing.fps)
    throw new Error('Episode ID and locked timing must agree');
  return <>
  {!isProduction && <Composition
    id="BridgeShort"
    component={BridgeShort}
    durationInFrames={BRIDGE_FRAMES}
    fps={FPS}
    width={1080}
    height={1920}
  />}
  <Composition id={episode.id} component={DirectedEpisode} defaultProps={packet}
    durationInFrames={packet.plan.total} fps={packet.plan.fps} width={1080} height={1920}/>
  </>;
};
