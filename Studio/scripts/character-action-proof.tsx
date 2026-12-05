import React, {useLayoutEffect, useRef} from '../assets/remotion-starter/node_modules/react';
import {AbsoluteFill, Composition, registerRoot, useCurrentFrame} from '../assets/remotion-starter/node_modules/remotion';
import {bodySide, Pen, PARENT} from '../assets/remotion-starter/src/videos/bridge/toon';
import {contactAction} from './character-action';

const Film = () => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const lever = frame >= 120;
  const local = frame % 120;
  const action = contactAction(local, {
    start: 10, contact: 36, effect: 65, end: 90,
    target: lever ? [470, 610] : [465, 670],
    destination: lever ? [605, 685] : [455, 565],
    pivot: lever ? [475, 760] : undefined,
  });
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, 700, 1050);
    // Use the approved drawing functions and outfit without changing their appearance.
    bodySide(new Pen(g), PARENT, {mode: 'push', pose: action.pose, hand: action.hand, expr: action.complete ? 'smile' : 'neutral', seed: 77});
    g.strokeStyle = '#e0ba77'; g.lineWidth = 7;
    if (lever) {
      g.strokeRect(450, 730, 120, 150);
      const grip = action.attached ? action.hand : [470, 610];
      g.beginPath(); g.moveTo(475, 760); g.lineTo(grip[0], grip[1]); g.stroke();
      g.fillStyle = action.complete ? '#84c998' : '#a56d67';
      g.fillRect(535, 755, 20, 20);
    } else {
      g.fillStyle = '#9aa7b5'; g.fillRect(410, 695, 150, 22);
    }
    const position = action.attached ? action.hand : lever ? [470, 610] : [465, 670];
    g.fillStyle = '#e0ba77';
    g.beginPath(); g.arc(position[0], position[1], lever ? 11 : 25, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#5d5262';g.lineWidth = 3;g.stroke();
    g.strokeStyle = '#657383';g.lineWidth = 3;
    g.beginPath();g.moveTo(100, 985);g.lineTo(600, 985);g.stroke();
  }, [frame]);
  return <AbsoluteFill style={{background: '#182431', color: '#edf1f5', fontFamily: 'Arial'}}>
    <div style={{padding: 24, fontSize: 29}}>{lever ? 'Operate a lever' : 'Pick up an object'}</div>
    <canvas ref={ref} width={700} height={1050} style={{position: 'absolute', width: 540, height: 810, top: 80}}/>
    <div style={{position: 'absolute', bottom: 28, left: 24, fontSize: 22}}>{action.phase} · frame {frame}</div>
  </AbsoluteFill>;
};
registerRoot(() => <Composition id="CharacterActionProof" component={Film} width={540} height={960} fps={30} durationInFrames={240}/>);
