// Contact-driven action timing for the existing bodySide push pose.
export type Point = [number, number];
export type ContactAction = {
  start: number; contact: number; effect: number; end: number;
  target: Point; destination: Point;
  pivot?: Point;
};
const smooth = (value: number) => {
  const u = Math.max(0, Math.min(1, value));
  return u * u * (3 - 2 * u);
};

export function blinkClosureAt(frame: number, seed: number) {
  const period=106+((seed%23)+23)%23;
  const phase=((frame+7*seed)%period+period)%period;
  const blink=phase-(period-8);
  return smooth(blink/2)*smooth((7-blink)/5);
}

export function contactAction(frame: number, action: ContactAction) {
  const {start, contact, effect, end, target, destination} = action;
  if (![start, contact, effect, end].every(Number.isInteger) ||
      !(start < contact && contact < effect && effect < end) ||
      ![...target, ...destination].every(Number.isFinite)) {
    throw new Error('Action needs ordered frame landmarks and finite hand targets');
  }
  const reach = smooth((frame - start) / (contact - start));
  const manipulation = smooth((frame - contact) / (effect - contact));
  let hand: Point = [
    target[0] + (destination[0] - target[0]) * manipulation,
    target[1] + (destination[1] - target[1]) * manipulation,
  ];
  if (action.pivot) {
    const [x, y] = action.pivot;
    const radius = Math.hypot(target[0] - x, target[1] - y);
    const endRadius = Math.hypot(destination[0] - x, destination[1] - y);
    if (![x, y].every(Number.isFinite) || radius <= 0 || Math.abs(radius - endRadius) > 0.01) {
      throw new Error('A lever needs finite pivot coordinates and equal endpoint radii');
    }
    const startAngle = Math.atan2(target[1] - y, target[0] - x);
    const endAngle = Math.atan2(destination[1] - y, destination[0] - x);
    const difference = Math.atan2(Math.sin(endAngle - startAngle), Math.cos(endAngle - startAngle));
    const angle = startAngle + difference * manipulation;
    hand = [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
  }
  return {
    // At full reach the existing rig lands the hand exactly at the supplied target.
    pose: reach, hand, manipulation,
    attached: frame >= contact,
    complete: frame >= effect,
    phase: frame < start ? 'anticipation' : frame < contact ? 'reach' :
      frame < effect ? 'manipulate' : frame < end ? 'settle' : 'hold',
  };
}

export type Position3 = [number, number, number];
export type RootMotion = {kind: 'linear' | 'jump'; from: Position3; to: Position3;
  arcHeight?: number; fromYaw?: number; toYaw?: number; turnFrames?: number};
export type RootAction = {actor: string; contact: string; effect: string; motion?: RootMotion};
export type SupportMotion = {actor:string; riders?:string[]};
export type MotionState = {position: Position3; yaw: number; distance: number; settle?: number};

/** Deterministic world travel; walking gait can use distance, and jump poses can use the same landmarks. */
export function rootMotionAt(frame: number, first: number, last: number, motion: RootMotion): MotionState {
  if (!(first < last) || !['linear','jump'].includes(motion.kind) ||
      ![...motion.from,...motion.to,motion.arcHeight??0,motion.fromYaw??0,motion.toYaw??0].every(Number.isFinite)) {
    throw new Error('Root motion needs finite coordinates and ordered contact/effect frames');
  }
  const u=Math.max(0,Math.min(1,(frame-first)/(last-first)));
  const k=motion.kind==='jump'?u*u*(3-2*u):u;
  const position=motion.from.map((v,i)=>v+(motion.to[i]-v)*k) as Position3;
  if(motion.kind==='jump')position[1]+=(motion.arcHeight??0)*Math.sin(Math.PI*u);
  const start=motion.fromYaw??0,end=motion.toYaw??start;
  const turn=smooth((frame-first)/(motion.turnFrames??(last-first)));
  const difference=Math.atan2(Math.sin(end-start),Math.cos(end-start));
  return {position,yaw:start+difference*turn,distance:Math.hypot(...motion.to.map((v,i)=>v-motion.from[i]))*k};
}

export function translatePoint(point:Position3, offset:Position3):Position3 {
  return [point[0]+offset[0],point[1]+offset[1],point[2]+offset[2]];
}

export function motionStatesAt(frame: number, timing: {events: Record<string,number>; actions?: RootAction[]},
                              supportMotion?: SupportMotion): Record<string,MotionState> {
  const states:Record<string,MotionState>={};
  const actors=[...new Set((timing.actions??[]).filter(a=>a.motion).map(a=>a.actor))];
  for(const actor of actors){
    const actions=(timing.actions??[]).filter(a=>a.actor===actor&&a.motion).sort((a,b)=>timing.events[a.contact]-timing.events[b.contact]);
    const chosen=actions.findLast(a=>frame>=timing.events[a.contact])??actions[0];
    const state=rootMotionAt(frame,timing.events[chosen.contact],timing.events[chosen.effect],chosen.motion!);
    for (const prior of actions) {
      if (prior === chosen) break;
      if (prior.motion!.kind === 'linear') state.distance += Math.hypot(...prior.motion!.to.map((v,i)=>v-prior.motion!.from[i]));
    }
    const finished=timing.events[chosen.effect], begins=timing.events[chosen.contact];
    const next=actions[actions.indexOf(chosen)+1];
    if(frame<begins) state.settle=smooth((begins-frame)/8);
    else if(frame>=finished) {
      const recovery=smooth((frame-finished)/8);
      state.settle=next ? Math.min(recovery,smooth((timing.events[next.contact]-frame)/8)) : recovery;
    }
    states[actor]=state;
  }
  if(supportMotion) {
    const support=states[supportMotion.actor];
    if(!support)throw new Error('supportMotion names an actor with no motion');
    for(const rider of supportMotion.riders ?? []) {
      states[rider].position=translatePoint(states[rider].position,support.position);
    }
  }
  return states;
}
