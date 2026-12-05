import React from 'react';
import {AbsoluteFill,Composition,getInputProps,registerRoot,useCurrentFrame} from 'remotion';
import {BridgeShort} from './bridge';
import {historyDirection} from './timeline';
const Film=()=>{
 const frame=useCurrentFrame(),packet=getInputProps() as any,state=historyDirection(frame,packet),seconds=frame/packet.timing.fps;
 const caption=packet.captions?.find((item:any)=>seconds>=item.s&&seconds<item.e);
 return <AbsoluteFill><BridgeShort sourceFrame={state.sourceFrame} cameraOverride={state.camera} focusOverride={state.focus} highlightBoltHalves={frame>=packet.timing.events.payoff} disableFlash/>
 {packet.preview&&<div style={{position:'absolute',top:20,left:20,padding:12,color:'white',background:'#17212dcc',font:'24px Arial'}}>Timing preview · speech review pending</div>}
 {state.label&&<div style={{position:'absolute',top:100,left:35,right:35,padding:12,textAlign:'center',color:'#243d53',background:'#f6f0dfdd',font:'bold 31px Arial'}}>{state.label}</div>}
 {caption&&<div style={{position:'absolute',top:packet.captionY-35,left:68,right:68,textAlign:'center',color:'#edf7ff',font:'bold 52px Arial',WebkitTextStroke:'5px #2e1b1d',paintOrder:'stroke fill'}}>{caption.text}</div>}
 </AbsoluteFill>;
};
registerRoot(()=><><Composition id="HistoryRegression" component={Film} width={1080} height={1920} fps={30} durationInFrames={(getInputProps() as any).timing.total}/><Composition id="HistoryLookProof" component={BridgeShort} width={1080} height={1920} fps={30} durationInFrames={2025}/></>);
