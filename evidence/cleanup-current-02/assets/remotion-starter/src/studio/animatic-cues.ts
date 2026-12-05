type Cue={id:string;event?:string;offsetFrames?:number;duration?:number;priority:number};
type Music={startFrame:number;endFrame:number;identity:string;sourceOffset?:number;recipe?:{kind:string;tempo?:number;intensity?:{event:string;value:number}[]}};
export type AnimaticAudio={fps:number;cues:Cue[];music:Music[]};
type Timing={events:Record<string,number>};

/** Display actual plan landmarks, not guessed waveform peaks or acoustic approval. */
export function animaticCues(frame:number,timing:Timing,audio:AnimaticAudio){
 const included=audio.cues.filter(c=>c.priority>0).map(c=>{
  const start=timing.events[c.event??'']+(c.offsetFrames??0);
  if(!Number.isFinite(start)||!Number.isFinite(c.duration)||c.duration! <= 0)throw new Error('Invalid animatic audio landmark');
  return {...c,start,end:start+c.duration!*audio.fps};
 }).sort((a,b)=>a.start-b.start);
 const active=included.filter(c=>frame>=c.start&&frame<c.end),next=included.find(c=>c.start>frame);
 const section=audio.music.find(m=>frame>=m.startFrame&&frame<m.endFrame);
 let intensity:number|undefined,barIntensity:number|undefined;
 if(section?.recipe?.kind==='score'&&section.recipe.intensity?.length){
  const points=section.recipe.intensity.map(p=>({frame:timing.events[p.event],value:p.value}));
  if(points.some((p,i)=>!Number.isFinite(p.frame)||!Number.isFinite(p.value)||p.value<0||p.value>1||(i>0&&p.frame<points[i-1].frame)))throw new Error('Invalid music intensity landmarks');
  const sample=(at:number)=>{const i=points.findLastIndex(p=>p.frame<=at);if(i<0)return points[0].value;const a=points[i],b=points[i+1];return b?a.value+(b.value-a.value)*(at-a.frame)/(b.frame-a.frame):a.value;};
  intensity=sample(frame);
  const barFrames=audio.fps*240/(section.recipe.tempo??100);
  const sourceFrame=frame-section.startFrame+(section.sourceOffset??section.startFrame/audio.fps)*audio.fps;
  barIntensity=sample(Math.floor(sourceFrame/barFrames)*barFrames);
 }
 const landmarks=Object.entries(timing.events).sort((a,b)=>a[1]-b[1]);
 const previousEvent=landmarks.findLast(([,at])=>at<=frame),nextEvent=landmarks.find(([,at])=>at>frame);
 return {active:active.map(c=>({id:c.id,priority:c.priority,start:c.start,end:c.end})),next:next?{id:next.id,priority:next.priority,start:next.start}:null,omitted:audio.cues.filter(c=>c.priority===0).length,music:section?{identity:section.identity,intensity,barIntensity}:null,previousEvent,nextEvent};
}
