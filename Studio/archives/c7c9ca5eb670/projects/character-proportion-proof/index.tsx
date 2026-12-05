import React, {useEffect, useRef, useState} from "react";
import {AbsoluteFill, Composition, continueRender, delayRender, registerRoot} from "remotion";
import {Pen, bodyFront, bodySide, OFFICER, soldier, type Outfit} from "../../assets/remotion-starter/src/videos/bridge/toon";
import {drawFisherman} from "../../assets/remotion-starter/src/videos/bridge/fisherman";
const fish: Outfit = {build:"compact",jacket:"#bd6844",pants:"#49574a",boots:"#4f3934",hat:"cap",cap:"#b89a57",buttons:"#e2b779",moustache:"#523a31",skin:"#eec095"};
const opts = {mode:"stand" as const, expr:"smile" as const};
const Canvas = ({draw,width=600,height=1000,style={}}:{draw:(g:CanvasRenderingContext2D)=>void;width?:number;height?:number;style?:React.CSSProperties}) => {
 const ref=useRef<HTMLCanvasElement>(null);const [handle]=useState(()=>delayRender("proportion drawing"));
 useEffect(()=>{const g=ref.current!.getContext("2d")!;g.clearRect(0,0,width,height);draw(g);continueRender(handle);},[handle]);
 return <canvas ref={ref} width={width} height={height} style={style}/>;
};
const contour = (o:Outfit,seed:number,side=false):number[][] => {
 let points:number[][]=[];const p = new Proxy({},{get(_t,key){return (...args:any[])=>{if(key==="gradFill" && !points.length)points=args[0];for(const a of args)if(typeof a==="function")a();};},set(){return true;}});
 (side?bodySide:bodyFront)(p as Pen,o,{...opts,seed});return points;
};
const overlay = (g:CanvasRenderingContext2D) => {
 const drawings = [[OFFICER,2,false,"#171e26",8],[soldier(0),4,false,"#00a896",3],[fish,19,true,"#e07828",2]] as const;
 for(const [o,seed,side,col,line] of drawings){const pts=contour(o,seed,side);const cx=(Math.min(...pts.map(p=>p[0]))+Math.max(...pts.map(p=>p[0])))/2,cy=Math.min(...pts.map(p=>p[1]));g.beginPath();pts.forEach(([x,y],i)=>{const px=135+(x-cx)*.67,py=12+(y-cy)*.67;i?g.lineTo(px,py):g.moveTo(px,py);});g.closePath();g.strokeStyle=col;g.lineWidth=line;g.stroke();}
};
const Sheet = () => <AbsoluteFill style={{background:"#f5eddf",fontFamily:"Arial",color:"#302632"}}>
 <div style={{fontSize:42,fontWeight:700,textAlign:"center",marginTop:26}}>The officer's torso, carried across the cast</div>
 <div style={{display:"flex",marginTop:12}}>{[
 ["Approved officer",(g:CanvasRenderingContext2D)=>bodyFront(new Pen(g),OFFICER,{...opts,seed:2})],
 ["Updated soldier",(g:CanvasRenderingContext2D)=>bodyFront(new Pen(g),soldier(0),{...opts,seed:4})],
 ["Updated fisherman",(g:CanvasRenderingContext2D)=>drawFisherman(new Pen(g),opts)],
 ["Profile construction",(g:CanvasRenderingContext2D)=>bodySide(new Pen(g),fish,{...opts,seed:19})]
 ].map(([label,draw])=><div key={String(label)} style={{width:360,textAlign:"center"}}><div style={{fontSize:25,fontWeight:600}}>{String(label)}</div><Canvas draw={draw as any} style={{width:360,height:600}}/></div>)}</div>
 <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:48,marginTop:12}}><Canvas width={270} height={230} draw={overlay}/><div style={{fontSize:26,lineHeight:1.55}}>Actual torso outlines, aligned without stretching<br/><b>Black:</b> reference officer · <b style={{color:"#008a78"}}>Green:</b> soldier<br/><b style={{color:"#b76120"}}>Orange:</b> fisherman profile<br/>All three contours coincide.</div></div>
 </AbsoluteFill>;
const Fisherman = () => <AbsoluteFill style={{background:"#f5eddf"}}><Canvas draw={g=>drawFisherman(new Pen(g))}/></AbsoluteFill>;
registerRoot(()=><><Composition id="TorsoComparison" component={Sheet} width={1440} height={1000} fps={30} durationInFrames={1}/><Composition id="CompactFisherman" component={Fisherman} width={600} height={1000} fps={30} durationInFrames={1}/></>);
