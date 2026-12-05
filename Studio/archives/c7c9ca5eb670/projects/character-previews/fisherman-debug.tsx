import React, {useLayoutEffect, useRef} from "react";
import {AbsoluteFill, Composition, registerRoot} from "remotion";
import {Pen} from "../../assets/remotion-starter/src/videos/bridge/toon";
import {drawFisherman} from "./stick-fisherman";

function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, 1400, 1640);
    ctx.save();
    ctx.scale(2, 2);
    ctx.translate(350, 727);
    ctx.scale(0.75, 0.75);
    ctx.translate(-300, -975);

    const pen = new Pen(ctx);
    pen.ell(300, 981, 109, 12, "#513c381e", 0);
    drawFisherman(pen);
    ctx.restore();
  }, []);

  return (
    <AbsoluteFill style={{background: "radial-gradient(ellipse at 44% 35%, #fff8ed, #e5d8c3)", color: "#34252d"}}>
      <div style={{position: "absolute", top: 46, width: "100%", textAlign: "center", font: "600 34px Georgia, serif"}}>
        Lake Peigneur Fisherman
      </div>
      <canvas ref={canvas} width={1400} height={1640} style={{width: 700, height: 820}} />
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="FishermanStick" component={Preview} fps={30} width={700} height={820} durationInFrames={1} />;
}

registerRoot(Root);
