import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {PCFShadowMap} from 'three';
import {EpisodeScene, type EpisodePacket} from './EpisodeScene';
export type {EpisodePacket} from './EpisodeScene';

export function DirectedEpisode(packet:EpisodePacket) {
  const frame=useCurrentFrame();
  const screen = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const visibleCopy = screen.current?.textContent?.trim() ?? '';
    if (visibleCopy) {
      throw new Error('The production picture contains unintended screen text');
    }
  }, [frame]);
  return <AbsoluteFill ref={screen}><ThreeCanvas width={1080} height={1920} shadows={{type:PCFShadowMap}} camera={{near:.04,far:600}} gl={{antialias:false}}><EpisodeScene packet={packet}/></ThreeCanvas>
  </AbsoluteFill>;
}
