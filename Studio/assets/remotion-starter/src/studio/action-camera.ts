export type V3 = [number, number, number];
export type CameraPose = {pos: V3; look: V3; fov: number; roll: number};
export type CameraKey = CameraPose & {frame: number; travelFrames?: number; delayFrames?: number};
const ease = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Frame-driven world-space travel. Author keys at story handoffs, not fixed cut intervals. */
export function directedCamera(frame: number, keys: CameraKey[]): CameraPose {
  if (!Number.isFinite(frame) || keys.length < 2 || keys.some((key, i) =>
    !Number.isInteger(key.frame) || (i > 0 && key.frame <= keys[i - 1].frame) ||
    ![...key.pos, ...key.look, key.fov, key.roll].every(Number.isFinite) ||
    key.fov <= 0 || key.fov >= 180 ||
    (key.travelFrames !== undefined && (!Number.isInteger(key.travelFrames) || key.travelFrames < 1)) ||
    (key.delayFrames !== undefined && (!Number.isInteger(key.delayFrames) || key.delayFrames < 0)))) {
    throw new Error('Camera needs ordered frame keys, finite poses and positive travel durations');
  }
  if (frame <= keys[0].frame) return keys[0];
  if (frame >= keys.at(-1)!.frame) return keys.at(-1)!;
  const i = keys.findIndex((key, n) => n < keys.length - 1 && frame >= key.frame && frame < keys[n + 1].frame);
  const a = keys[i], b = keys[i + 1], span = b.frame - a.frame;
  const delay = b.delayFrames ?? 5, duration = b.travelFrames ?? 22;
  if (delay + duration > span) throw new Error('Camera travel must fit between its story keys');
  const local = frame - a.frame;
  const k = .15 * ease(local / span) + .85 * ease((local - delay) / duration);
  const blend = (x: V3, y: V3) => x.map((v, n) => v + (y[n] - v) * k) as V3;
  return {pos: blend(a.pos, b.pos), look: blend(a.look, b.look),
    fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k};
}

export type FocalTarget = {world: V3} | {actor: string; offset?: V3};
export type WorldCameraBeat = {start: number; camera: {
  world: CameraPose; worldStart?: CameraPose; openingArrivalFrames?: number;
  travelFrames?: number; delayFrames?: number;
  followActor?: string; orbitWithActor?: boolean;
  focusTarget?: FocalTarget;
  departure?: {frame: number; pose: CameraPose; focusTarget?: FocalTarget}; inspectionTarget?: string;
  holdReason?: string; cut?: boolean; inspectionPath?: 'orbit'; farBlurPx?: number;
}};
export type ActorStates = Record<string, {position: V3; yaw: number}>;
export type CameraPlan = {total: number; beats: WorldCameraBeat[]; cameraMode?: 'inspection-v1' | 'inspection-v2'};
const blendPose = (a: CameraPose, b: CameraPose, k: number): CameraPose => {
  const vector = (x: V3, y: V3) => x.map((v, i) => v + (y[i] - v) * k) as V3;
  return {pos: vector(a.pos, b.pos), look: vector(a.look, b.look),
    fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k};
};
const mixPose = (a: CameraPose, b: CameraPose, t: number) => blendPose(a, b, ease(t));
const orbitalAngle = (p: CameraPose) => Math.atan2(p.pos[0] - p.look[0], p.pos[2] - p.look[2]);
const shortestTurn = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));

// Preserve the horizontal radius around the interpolated focal point while changing sides.
function orbitAlong(a: CameraPose, b: CameraPose, k: number): CameraPose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const pose = blendPose(a, b, k);
  const ax = a.pos[0] - a.look[0], az = a.pos[2] - a.look[2];
  const bx = b.pos[0] - b.look[0], bz = b.pos[2] - b.look[2];
  const start = Math.atan2(ax, az), delta = Math.atan2(bx, bz) - start;
  const yaw = start + k * Math.atan2(Math.sin(delta), Math.cos(delta));
  const radius = (1-k) * Math.hypot(ax, az) + k * Math.hypot(bx, bz);
  pose.pos[0] = pose.look[0] + radius * Math.sin(yaw);
  pose.pos[2] = pose.look[2] + radius * Math.cos(yaw);
  return pose;
}
const orbitPose = (a: CameraPose, b: CameraPose, t: number) => orbitAlong(a, b, ease(t));

type PoseKey = {frame: number; pose: CameraPose};
function sameCameraSpace(a: WorldCameraBeat, b: WorldCameraBeat) {
  return a.camera.followActor === b.camera.followActor &&
    !!a.camera.orbitWithActor === !!b.camera.orbitWithActor;
}

/** Monotone cubic interpolation. A shared derivative carries motion through each authored key. */
function continuousPose(frame: number, keys: PoseKey[], movingAtStart: boolean, movingAtEnd: boolean): CameraPose {
  const index = Math.min(keys.length - 2, keys.findLastIndex(key => key.frame <= frame));
  const a = keys[index], b = keys[index + 1], span = b.frame - a.frame;
  if (frame === a.frame) return a.pose;
  if (frame === b.frame) return b.pose;
  const t = (frame - a.frame) / span, quadratic = t*t, cubic = quadratic*t;

  const interpolate = (value: (pose: CameraPose) => number) => {
    const rate = (left: PoseKey, right: PoseKey) =>
      (value(right.pose) - value(left.pose)) / (right.frame - left.frame);
    const slope = (i: number) => {
      if (i === 0) return movingAtStart ? rate(keys[0], keys[1]) : 0;
      if (i === keys.length - 1) return movingAtEnd ? rate(keys[i-1], keys[i]) : 0;
      const before = keys[i-1], at = keys[i], after = keys[i+1];
      const left = rate(before, at), right = rate(at, after);
      if (left * right <= 0) return 0; // flat interval or a genuine reversal
      const h0 = at.frame - before.frame, h1 = after.frame - at.frame;
      const w0 = 2*h1 + h0, w1 = h1 + 2*h0;
      return (w0 + w1) / (w0 / left + w1 / right);
    };
    const start = value(a.pose), end = value(b.pose);
    return start + (3*quadratic - 2*cubic)*(end - start)
      + span*((cubic - 2*quadratic + t)*slope(index) + (cubic - quadratic)*slope(index+1));
  };
  const vector = (key: 'pos' | 'look'): V3 =>
    [interpolate(p=>p[key][0]),interpolate(p=>p[key][1]),interpolate(p=>p[key][2])];
  return {pos: vector('pos'), look: vector('look'), fov: interpolate(p=>p.fov), roll: interpolate(p=>p.roll)};
}

function continuousInspection(frame: number, index: number, beats: WorldCameraBeat[]): CameraPose | undefined {
  const connected = (at: number) => !beats[at+1].camera.cut && sameCameraSpace(beats[at], beats[at+1]);
  let first = index, last = index;
  while (first > 0 && connected(first-1)) first--;
  while (last+1 < beats.length && connected(last)) last++;
  const lastDeparture = beats[last].camera.departure!.frame;
  if (frame > lastDeparture) return undefined; // retain authored holds and cross-space tracking
  const keys: PoseKey[] = [];
  for (let i = first; i <= last; i++) {
    const {start, camera} = beats[i], end = camera.departure!;
    const opensInMotion = i === 0 && camera.worldStart;
    if (opensInMotion) keys.push({frame: 0, pose: camera.worldStart!});
    const arrival = opensInMotion ? (camera.openingArrivalFrames ?? 27) : start;
    keys.push({frame: arrival, pose: camera.world});
    if (camera.inspectionPath === 'orbit') {
      const turn = Math.abs(shortestTurn(orbitalAngle(end.pose) - orbitalAngle(camera.world)));
      const sections = Math.max(2, Math.ceil(turn / (Math.PI / 16)));
      for (let point = 1; point < sections; point++) {
        const t = point / sections;
        keys.push({frame: arrival + (end.frame - arrival)*t, pose: orbitAlong(camera.world, end.pose, t)});
      }
    }
    keys.push(end);
  }
  const next = beats[last+1];
  const movingIn = first > 0 && beats[first].camera.cut === true;
  const movingOut = next?.camera.cut === true && next.start === lastDeparture + 1;
  return continuousPose(frame, keys, movingIn, movingOut);
}

/** Interpolate depth treatment across a continuous handoff. Change it on the edit for cuts. */
export function farBlurAt(frame: number, plan: CameraPlan): number {
  const index = plan.beats.findLastIndex(b => b.start <= frame);
  if (index < 0) return 0;
  const camera = plan.beats[index].camera, current = camera.farBlurPx ?? 0;
  const next = plan.beats[index+1], from = camera.departure?.frame;
  if (!next || next.camera.cut || from === undefined || frame <= from) return current;
  return current + ((next.camera.farBlurPx ?? 0)-current)*ease((frame-from)/(next.start-from));
}
/** Resolve the lens on the same arrival, inspection and departure clock as the camera. */
export function focalPointAt(frame: number, plan: CameraPlan, pose: CameraPose, actors: ActorStates = {}): V3 | undefined {
  const index = plan.beats.findLastIndex(beat => beat.start <= frame);
  const beat = plan.beats[index];
  if (!beat) return undefined;
  const {camera} = beat;
  const departure = camera.departure;
  const target = camera.focusTarget;
  const endTarget = departure?.focusTarget ?? target;
  const resolve = (focus: FocalTarget | undefined): V3 => {
    if (!focus) return pose.look;
    if ('world' in focus) return focus.world;
    const state = actors[focus.actor];
    if (!state) throw new Error('Missing focus actor '+focus.actor);
    const offset = focus.offset ?? [0, 0, 0];
    return [state.position[0]+offset[0], state.position[1]+offset[1], state.position[2]+offset[2]];
  };
  const blend = (from: FocalTarget | undefined, to: FocalTarget | undefined, progress: number) => {
    if (!from && !to) return undefined;
    const a = resolve(from), b = resolve(to), k = ease(progress);
    return a.map((value, axis) => value + (b[axis]-value)*k) as V3;
  };
  if (departure && frame <= departure.frame && departure.focusTarget) {
    const arrival = index === 0 && camera.worldStart ? (camera.openingArrivalFrames ?? 27) : beat.start;
    return blend(target, endTarget, (frame-arrival)/(departure.frame-arrival));
  }
  const next = plan.beats[index+1];
  if (departure && frame > departure.frame && next && !next.camera.cut) {
    return blend(endTarget, next.camera.focusTarget, (frame-departure.frame)/(next.start-departure.frame));
  }
  const held = departure && frame > departure.frame ? endTarget : target;
  return held ? resolve(held) : undefined;
}

function inWorld(pose: CameraPose, beat: WorldCameraBeat, states: ActorStates): CameraPose {
  if (!beat.camera.followActor) return {...pose, pos: [...pose.pos], look: [...pose.look]};
  const state = states[beat.camera.followActor];
  if (!state) throw new Error(`Missing camera actor ${beat.camera.followActor}`);
  const yaw = beat.camera.orbitWithActor ? state.yaw : 0, c = Math.cos(yaw), s = Math.sin(yaw);
  const transform = ([x,y,z]: V3): V3 => [x*c+z*s+state.position[0], y+state.position[1], -x*s+z*c+state.position[2]];
  return {...pose, pos: transform(pose.pos), look: transform(pose.look)};
}
/** Arrival -> authored inspection -> handoff. Endpoint actors are sampled at endpoint time. */
function inspectionCamera(frame: number, plan: CameraPlan, actors: ActorStates, actorsAt?: (frame: number) => ActorStates): CameraPose {
  const {beats, total} = plan;
  if (!Number.isFinite(frame) || !Number.isInteger(total) || total < 2 || !beats.length || beats[0].start !== 0)
    throw new Error('Inspection camera needs finite time and a plan beginning at zero');
  const arrival = (b: WorldCameraBeat, i: number) => i === 0 && b.camera.worldStart ? (b.camera.openingArrivalFrames ?? 27) : b.start;
  for (let i=0; i<beats.length; i++) {
    const b=beats[i], end=beats[i+1]?.start ?? total;
    const d=b.camera.departure;
    const poses=[b.camera.world, d?.pose, ...(b.camera.worldStart ? [b.camera.worldStart] : [])];
    if (!Number.isInteger(b.start) || !Number.isInteger(arrival(b,i)) || end<=b.start || !d || !Number.isInteger(d.frame) || d.frame<=arrival(b,i) || d.frame>=end ||
        typeof b.camera.inspectionTarget!=='string' || !b.camera.inspectionTarget.trim() || (i===beats.length-1 && d.frame!==total-1) ||
        poses.some(p=>!p || p.pos.length!==3 || p.look.length!==3 || ![...p.pos,...p.look,p.fov,p.roll].every(Number.isFinite) || p.fov<=0 || p.fov>=180 || p.pos.every((v,n)=>v===p.look[n])))
      throw new Error(`Invalid inspection departure at beat ${i+1}`);
    const identical=b.camera.world.pos.every((v,n)=>v===d.pose.pos[n]) && b.camera.world.look.every((v,n)=>v===d.pose.look[n]) && b.camera.world.fov===d.pose.fov && b.camera.world.roll===d.pose.roll;
    if (identical && (typeof b.camera.holdReason!=='string' || !b.camera.holdReason.trim()))
      throw new Error(`Beat ${i+1} needs a purposeful inspection or a holdReason`);
  }
  const f=Math.max(0,Math.min(total-1,frame));
  const index=beats.findLastIndex(b=>f>=b.start), b=beats[index], d=b.camera.departure!;
  if (plan.cameraMode==='inspection-v2') {
    const pose=continuousInspection(f,index,beats);
    if (pose) return inWorld(pose,b,actors);
  }
  const at=arrival(b,index);
  if (index===0 && b.camera.worldStart && f<at)
    return inWorld(mixPose(b.camera.worldStart,b.camera.world,f/at),b,actors);
  if (f<=d.frame) {
    const interpolate = b.camera.inspectionPath === 'orbit' ? orbitPose : mixPose;
    return inWorld(interpolate(b.camera.world,d.pose,(f-at)/(d.frame-at)),b,actors);
  }
  const next=beats[index+1];
  if (!next) return inWorld(d.pose,b,actors);
  if (next.camera.cut) return inWorld(d.pose,b,actors); // destination selected exactly at the cut frame
  if (sameCameraSpace(b,next)) return inWorld(mixPose(d.pose,next.camera.world,(f-d.frame)/(next.start-d.frame)),b,actors);
  if ((b.camera.followActor || next.camera.followActor) && !actorsAt)
    throw new Error('A follow/world handoff needs actorsAt(frame) for deterministic endpoint transforms');
  const departureAt=(time:number)=>inWorld(d.pose,b,b.camera.followActor ? actorsAt!(time) : {});
  const arrivalAt=(time:number)=>inWorld(next.camera.world,next,next.camera.followActor ? actorsAt!(time) : {});
  const a=departureAt(d.frame), z=arrivalAt(next.start);
  const previous=departureAt(d.frame-1), following=arrivalAt(next.start+1);
  const span=next.start-d.frame, t=(f-d.frame)/span;
  const pose=mixPose(a,z,t);
  // Quintic Hermite tangent weights preserve the tracking velocity at either end.
  // Sample locally at the joins so an actor elsewhere in the transition cannot pull the camera.
  const tangentWeight=(u:number)=>span*u*(1-u)**3*(1+3*u);
  const launchWeight=tangentWeight(t), arrivalWeight=tangentWeight(1-t);
  for(const key of ['pos','look'] as const) {
    pose[key]=pose[key].map((value,i)=>value
      +launchWeight*(a[key][i]-previous[key][i])
      -arrivalWeight*(following[key][i]-z[key][i])) as V3;
  }
  return pose;
}
/** Use the same authored world poses for a perspective animatic and the episode renderer. */
export function cameraFromPlan(frame: number, plan: CameraPlan, actors: ActorStates = {}, actorsAt?: (frame: number) => ActorStates): CameraPose {
  if (plan.cameraMode === 'inspection-v1' || plan.cameraMode === 'inspection-v2') return inspectionCamera(frame, plan, actors, actorsAt);
  const first = plan.beats[0];
  if (!first || first.start !== 0 || !first.camera.world) throw new Error('World camera plan needs a pose at zero');
  const keys: CameraKey[] = [{...(first.camera.worldStart ?? first.camera.world), frame: 0}];
  const arrive = (at: number, beat: WorldCameraBeat) => {
    const previous = keys.at(-1)!;
    const span = at - previous.frame;
    if (span <= 0) throw new Error('World camera arrivals must increase');
    const delay = Math.min(beat.camera.delayFrames ?? 5, Math.max(0, span - 1));
    const duration = Math.min(beat.camera.travelFrames ?? 22, span - delay);
    if (span > delay + duration) keys.push({...previous, frame: at - delay - duration, delayFrames: 0, travelFrames: 1});
    keys.push({...beat.camera.world, frame: at, delayFrames: delay, travelFrames: duration});
  };
  if (first.camera.worldStart) arrive(first.camera.openingArrivalFrames ?? 27, first);
  for (const beat of plan.beats.slice(1)) arrive(beat.start, beat);
  if (keys.at(-1)!.frame < plan.total) keys.push({...keys.at(-1)!, frame: plan.total, delayFrames: 0, travelFrames: 1});
  const pose=directedCamera(frame, keys);
  const beat=plan.beats.findLast(b=>frame>=b.start)!;
  if(beat.camera.followActor){
    const state=actors[beat.camera.followActor];
    if(!state)throw new Error('Camera follow target has no authored world motion');
    const yaw=beat.camera.orbitWithActor?state.yaw:0,c=Math.cos(yaw),s=Math.sin(yaw);
    const transform=([x,y,z]:V3)=>[x*c+z*s+state.position[0],y+state.position[1],-x*s+z*c+state.position[2]] as V3;
    pose.pos=transform(pose.pos);pose.look=transform(pose.look);
  }
  return pose;
}

/** Approved brisk path for the interaction proof; episode paths follow their own actions. */
export function actionCamera(frame: number, total = 240, mode = 'brisk'): CameraPose {
  if (mode === 'static' || mode === 'orbit') {
    const u = Math.max(0, Math.min(1, frame / Math.max(1, total - 1)));
    const k = u * u * (3 - 2 * u), center = Math.atan2(1.1, 5.3);
    const angle = mode === 'static' ? center : center + .32 * (k - .5);
    const radius = Math.hypot(1.1, 5.3) * (mode === 'static' ? 1 : 1 - .12 * Math.sin(Math.PI * k));
    return {pos: [radius * Math.sin(angle), 7.8 - .15 * Math.sin(Math.PI * k), -22 + radius * Math.cos(angle)],
      look: [0, 7.05, -22], fov: 38, roll: 0};
  }
  const poses: CameraPose[] = [
    {pos: [-1.7, 9.8, -14.5], look: [0, 7.1, -22], fov: 46, roll: -.04},
    {pos: [.3, 7.55, -18.5], look: [.2, 7.05, -22], fov: 43, roll: .035},
    {pos: [1.85, 8.15, -18.8], look: [.2, 7.05, -22], fov: 48, roll: -.13},
    {pos: [-1.8, 8, -18.8], look: [.2, 7.05, -22], fov: 48, roll: .12},
    {pos: [-.7, 10.6, -17.2], look: [0, 6.9, -22], fov: 47, roll: -.06},
    {pos: [1.5, 7.25, -17.6], look: [.35, 7.1, -22], fov: 43, roll: .07},
    {pos: [.4, 7.8, -16.6], look: [0, 7.1, -22], fov: 41, roll: 0},
  ];
  return directedCamera(frame, poses.map((pose, i) => ({...pose, frame: Math.round(i * total / 6)})));
}
