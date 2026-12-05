import React from "react";
import {AbsoluteFill, Composition, registerRoot, useCurrentFrame} from "remotion";
import {Portrait} from "../../../shared-cartoon/Portrait";
import {buildTonga,returnFrontAngle} from "./world";
import {eruptionLook} from "./eruption";
import timeline from "./timing.json";

function Film() {
  const frame=useCurrentFrame();
  const orbit=frame>=timeline.globe&&frame<timeline.pulse;
  const returns=frame>=timeline.returns&&frame<timeline.end;
  const returnProgress=(frame-timeline.returns)/(timeline.end-timeline.returns);
  const lap=Math.min(3,1+Math.floor(returnFrontAngle(returnProgress)/(2*Math.PI)));
  const label=frame<timeline.globe?"TONGA · 15 JANUARY 2022":orbit?"SOUTH PACIFIC":
    frame>=timeline.speed&&frame<timeline.satellite?"ABOUT 300 M/S":
    frame>=timeline.satellite&&frame<timeline.barometers?"WEATHER SATELLITE":
    returns?"CIRCUIT "+lap:"";
  return <AbsoluteFill>
    <Portrait build={buildTonga} look={frame < timeline.globe ? eruptionLook : undefined} />
    {label&&<div style={{position:"absolute",top:229,left:0,right:0,textAlign:"center",
      fontFamily:"Arial, sans-serif",fontWeight:800,fontSize:36,letterSpacing:3.4,
      color:"#ffefcb",textShadow:"0 3px 2px #222337, 0 0 7px #222337"}}>{label}</div>}
  </AbsoluteFill>;
}

function Root(){
  return <Composition id="TongaPressureWave" component={Film} durationInFrames={timeline.total} fps={30} width={1080} height={1920}/>;
}

registerRoot(Root);
