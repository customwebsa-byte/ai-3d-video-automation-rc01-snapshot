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

export type WorldCameraBeat = {start: number; camera: {
  world: CameraPose; worldStart?: CameraPose; openingArrivalFrames?: number;
  travelFrames?: number; delayFrames?: number;
  followActor?: string; orbitWithActor?: boolean;
}};
/** Use the same authored world poses for a perspective animatic and the episode renderer. */
export function cameraFromPlan(frame: number, plan: {total: number; beats: WorldCameraBeat[]}, actors: Record<string,{position:V3;yaw:number}> = {}): CameraPose {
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
