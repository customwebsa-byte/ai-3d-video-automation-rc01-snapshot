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
export type StandingTurn = {angle: number; progress: number};
export type WalkTravel = {
  // Positions and heading are in the actor's current frame, before support translation.
  sample: (distance: number) => {position: Position3; yaw: number};
  beforeStart: boolean;
};
export type MotionState = {position: Position3; yaw: number; distance: number; settle?: number;
  standingTurn?: StandingTurn; walkTravel?: WalkTravel};

function yawChange(motion: RootMotion) {
  const from=motion.fromYaw??0, to=motion.toYaw??from;
  return Math.atan2(Math.sin(to-from),Math.cos(to-from));
}

function hasFixedPosition(motion: RootMotion) {
  return motion.kind==='linear' && motion.from.every((value,axis)=>value===motion.to[axis]);
}

function isStandingTurn(motion: RootMotion) {
  return hasFixedPosition(motion) && Math.abs(yawChange(motion))>1e-6;
}

function isStationaryHold(action: RootAction) {
  return hasFixedPosition(action.motion!) && !isStandingTurn(action.motion!);
}

function sharesPose(left: RootAction, right: RootAction, events: Record<string,number>) {
  const a=left.motion!, b=right.motion!;
  const yawDifference=(a.toYaw ?? a.fromYaw ?? 0)-(b.fromYaw ?? 0);
  return events[left.effect]<=events[right.contact]
    && a.to.every((value,axis)=>value===b.from[axis])
    && Math.abs(Math.sin(yawDifference/2))<=5e-7;
}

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
  const start=motion.fromYaw??0;
  const difference=yawChange(motion);
  const turnDuration=motion.turnFrames??(last-first);
  const progress=smooth((frame-first)/(isStandingTurn(motion) ? Math.min(turnDuration,last-first) : turnDuration));
  const state:MotionState={position,yaw:start+difference*progress,
    distance:Math.hypot(...motion.to.map((v,i)=>v-motion.from[i]))*k};
  if (isStandingTurn(motion)) state.standingTurn={angle:difference,progress};
  return state;
}

export function translatePoint(point:Position3, offset:Position3):Position3 {
  return [point[0]+offset[0],point[1]+offset[1],point[2]+offset[2]];
}

// A footfall can extend past an action boundary while the actor keeps walking.
function walkingTravel(actions: RootAction[], index: number, events: Record<string, number>,
                       state: MotionState, frame: number): WalkTravel | undefined {
  const walks = (motion: RootMotion) => motion.kind === 'linear' &&
    (motion.to[0] !== motion.from[0] || motion.to[2] !== motion.from[2]);
  if (!walks(actions[index].motion!)) return;
  const connected = (left: RootAction, right: RootAction) =>
    walks(left.motion!) && walks(right.motion!) && events[left.effect] === events[right.contact] &&
    left.motion!.to.every((value, axis) => value === right.motion!.from[axis]);
  let low = index, high = index;
  while (low > 0 && connected(actions[low - 1], actions[low])) low--;
  while (high + 1 < actions.length && connected(actions[high], actions[high + 1])) high++;
  const route = actions.slice(low, high + 1);
  const entryMotion = route[0].motion!;
  const entranceHeading = Math.atan2(entryMotion.from[2] - entryMotion.to[2], entryMotion.to[0] - entryMotion.from[0]);
  const requiresWorldPlants = route.some(({motion}) => {
    const {from, to, fromYaw = 0} = motion!;
    const direction = Math.atan2(from[2] - to[2], to[0] - from[0]);
    return Math.abs(Math.sin((fromYaw - direction) / 2)) > 1e-6 ||
      Math.abs(Math.sin((entranceHeading - direction) / 2)) > 1e-6 || Math.abs(yawChange(motion!)) > 1e-6;
  });
  if (!requiresWorldPlants) return;

  const length = (motion: RootMotion) => Math.hypot(...motion.to.map((value, axis) => value - motion.from[axis]));
  let startDistance = actions.slice(0, low).reduce((sum, {motion}) =>
    motion!.kind === 'linear' ? sum + length(motion!) : sum, 0);
  const parts = route.map(({motion, contact, effect}) => {
    const span = length(motion!);
    const part = {motion: motion!, start: startDistance, span, frames: events[effect] - events[contact]};
    startDistance += span;
    return part;
  });
  const {position: origin, yaw: actorYaw} = state;
  const cos = Math.cos(actorYaw), sin = Math.sin(actorYaw);
  return {
    beforeStart: frame < events[actions[low].contact],
    sample(distance) {
      const segment = parts.find(part => distance < part.start + part.span) ?? parts[parts.length - 1];
      const {motion, start, span, frames} = segment;
      const u = (distance - start) / span;
      const [x, y, z] = motion.from.map((value, axis) =>
        value + (motion.to[axis] - value) * u - origin[axis]);
      return {
        position: [cos * x - sin * z, y, sin * x + cos * z],
        yaw: (motion.fromYaw ?? 0) + yawChange(motion) * smooth(u * frames / (motion.turnFrames ?? frames)) - actorYaw,
      };
    },
  };
}

export function motionStatesAt(frame: number, timing: {events: Record<string,number>; actions?: RootAction[]},
                              supportMotion?: SupportMotion): Record<string,MotionState> {
  const states:Record<string,MotionState>={};
  const actors=[...new Set((timing.actions??[]).filter(a=>a.motion).map(a=>a.actor))];
  for(const actor of actors){
    const actions=(timing.actions??[]).filter(a=>a.actor===actor&&a.motion).sort((a,b)=>timing.events[a.contact]-timing.events[b.contact]);
    const index=Math.max(0,actions.findLastIndex(a=>frame>=timing.events[a.contact]));
    const chosen=actions[index];
    const state=rootMotionAt(frame,timing.events[chosen.contact],timing.events[chosen.effect],chosen.motion!);
    for (const prior of actions) {
      if (prior === chosen) break;
      if (prior.motion!.kind === 'linear') state.distance += Math.hypot(...prior.motion!.to.map((v,i)=>v-prior.motion!.from[i]));
    }
    // A hold fixes the root. Carry the incoming gait recovery across compatible holds.
    let poseIndex=index;
    while (poseIndex>0 && isStationaryHold(actions[poseIndex])
      && actions[poseIndex-1].motion!.kind==='linear'
      && sharesPose(actions[poseIndex-1],actions[poseIndex],timing.events)) poseIndex--;
    const poseAction=actions[poseIndex];
    let following=poseIndex+1;
    while (following<actions.length && isStationaryHold(actions[following])
      && sharesPose(actions[following-1],actions[following],timing.events)) following++;
    const next=actions[following];
    const holding=isStationaryHold(poseAction);
    const approachingWalk=next && !isStationaryHold(next) && !isStandingTurn(next.motion!);
    const preparing=holding && approachingWalk && sharesPose(actions[following-1],next,timing.events);
    const travel=walkingTravel(actions,preparing ? following : poseIndex,timing.events,state,frame);
    if(travel) state.walkTravel=travel;

    const finished=timing.events[poseAction.effect], begins=timing.events[poseAction.contact];
    if (holding) state.settle=preparing ? smooth((timing.events[next.contact]-frame)/8) : 1;
    else if (isStandingTurn(poseAction.motion!)) state.settle=1;
    else if (frame<begins) state.settle=smooth((begins-frame)/8);
    else if (frame>=finished) {
      const gap=next ? timing.events[next.contact]-finished : Infinity;
      const recoveryFrames=travel ? Math.max(1,Math.min(12,gap)) : 8;
      const recovery=smooth((frame-finished)/recoveryFrames);
      state.settle=approachingWalk ? Math.min(recovery,smooth((timing.events[next.contact]-frame)/8)) : recovery;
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
