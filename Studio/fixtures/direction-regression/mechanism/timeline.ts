import {directedCamera,cameraFromPlan,type CameraKey,type CameraPlan} from '../../../scripts/action-camera';

/** One camera timeline for the rendered mechanism and its perspective animatic. */
export function mechanismCamera(frame:number,timing:{events:Record<string,number>;total:number},plan?:CameraPlan){
  if(plan?.cameraMode==='inspection-v1')return cameraFromPlan(frame,plan);
  const events=timing.events;
  const wide = {pos: [1.8, 7.8, -16.7] as [number, number, number], look: [0, 7.05, -22] as [number, number, number], fov: 38, roll: 0};
  const detail = {pos: [1.1, 7.05, -19.2] as [number, number, number], look: [.2, 6.7, -22] as [number, number, number], fov: 36, roll: -.025};
  const keys: CameraKey[] = [{...wide, frame: 0}];
  const valve = {...detail, pos: [.8, 6.9, -19.3] as [number, number, number], look: [0, 6.4, -22] as [number, number, number]};
  const delivery = {...detail, pos: [1.45, 7.05, -19.1] as [number, number, number], look: [.3, 6.45, -22] as [number, number, number], roll: .025};
  const handoff = (at: number, pose: typeof wide) => {
    const previous = keys.at(-1)!;
    if (at - previous.frame > 27) keys.push({...previous, frame: at - 27});
    keys.push({...pose, frame: at});
  };
  handoff(27, detail);
  handoff(events.inlet, valve);
  handoff(events.compress, detail);
  handoff(events.outlet, delivery);
  handoff(events.refill, valve);
  handoff(events.failure, delivery);
  handoff(events.cycle, detail);
  handoff(events.pressure, delivery);
  handoff(events.illustration, wide);
  handoff(events.qualify, detail);
  handoff(events.payoff, wide);
  keys.push({...wide, frame: timing.total});
  return directedCamera(frame, keys);
}
