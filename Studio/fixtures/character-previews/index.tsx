import React,{useLayoutEffect,useRef} from "react";
import {AbsoluteFill,Composition,registerRoot} from "remotion";
import {characterTexture,type Role} from "./people";

const themes={
 fisherman:{label:"Lake Peigneur",role:"Fisherman",tag:"Discovery and reaction",tone:"#b6633d",bg:"#f1e7d3"},
 worker:{label:"Lake Peigneur",role:"Drill crew worker",tag:"Rig action and evacuation",tone:"#795321",bg:"#efe9d8"},
 operator:{label:"Tonga",role:"Monitoring operator",tag:"Instrument readout",tone:"#663872",bg:"#ece0ed"},
};

function Pose({role,alert}: {role:Role;alert?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useLayoutEffect(()=>{
   const map=characterTexture(role,alert?"alert":"neutral");
   const ctx=ref.current?.getContext("2d");
   if(ctx)ctx.drawImage(map.image,0,0);
   return ()=>map.dispose();
 },[role,alert]);
 return <div style={{position:"relative",width:465,height:542,background:"linear-gradient(169deg,#ffffff73,#ffffff14)",
   borderRadius:20,border:"1px solid #50384f24"}}>
   <div style={{position:"absolute",width:206,height:25,borderRadius:"50%",background:"#37283a1a",left:129,bottom:57}}/>
   <canvas ref={ref} width={650} height={870} style={{position:"absolute",width:392,height:524,left:37,top:-14}}/>
   <span style={{position:"absolute",bottom:21,width:"100%",textAlign:"center",fontSize:20,fontWeight:700,color:"#403344"}}>
     {alert?"Action pose":"Neutral pose"}
   </span>
 </div>;
}
function Sheet({role}: {role:Role}){
 const p=themes[role];
 return <AbsoluteFill style={{background:p.bg,color:"#2c2334",padding:"37px 65px",fontFamily:"Arial, sans-serif"}}>
   <div style={{color:p.tone,fontWeight:700,fontSize:22}}>{p.label}</div>
   <div style={{fontSize:58,fontWeight:750,marginTop:7,lineHeight:1.1}}>{p.role}</div>
   <div style={{marginTop:14,fontSize:23,color:"#504253"}}>{p.tag}</div>
   <div style={{display:"flex",gap:26,marginTop:25}}><Pose role={role}/><Pose role={role} alert/></div>
 </AbsoluteFill>;
}
function Root(){
  return <>{(["fisherman","worker","operator"] as Role[]).map(role=><Composition key={role} id={role}
    component={Sheet} defaultProps={{role}} fps={30} width={1120} height={766} durationInFrames={1}/>)}</>;
}
registerRoot(Root);
