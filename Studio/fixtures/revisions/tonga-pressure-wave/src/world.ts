import * as T from "three";
import {aim,card,mesh,mix,ramp,rng,shotAt,texture} from "../../../shared-cartoon/scene";
import {bodyFront, Pen, type Outfit} from "../../../../assets/remotion-starter/src/videos/bridge/toon";
import {buildEruption} from "./eruption";
import land from "./land.json";
import timing from "./timing.json";

const order=["blast","globe","pulse","speed","satellite","barometers","returns","end"] as const;
const radians=Math.PI/180;
const location=(lat:number,lon:number)=>new T.Vector3(
  Math.cos(lat*radians)*Math.cos(lon*radians),Math.sin(lat*radians),-Math.cos(lat*radians)*Math.sin(lon*radians),
);
const source=location(-20.55,-175.39);
const east=new T.Vector3().crossVectors(new T.Vector3(0,1,0),source).normalize();
const north=new T.Vector3().crossVectors(source,east).normalize();
export const returnFrontAngle=(u:number)=>mix(5.82,Math.PI*6,u);

function mapTexture() {
  const width=2048,height=1024, rand=rng(33);
  return texture(width,height,c=>{
    const ocean=c.createLinearGradient(0,0,0,height);
    ocean.addColorStop(0,"#4b688d"); ocean.addColorStop(.48,"#417b91"); ocean.addColorStop(1,"#394f78");
    c.fillStyle=ocean; c.fillRect(0,0,width,height);
    for(let i=0;i<8600;i++){
      c.fillStyle=i%3===0?"#c3e2dc15":"#152c4525";
      c.fillRect(rand()*width,rand()*height,3+rand()*13,.65+rand()*1.7);
    }
    const terrain=c.createLinearGradient(0,0,0,height);
    terrain.addColorStop(0,"#b5c6b1"); terrain.addColorStop(.26,"#95ab79");
    terrain.addColorStop(.55,"#b2a365"); terrain.addColorStop(.73,"#a69766");
    terrain.addColorStop(1,"#b2c8b9");
    c.fillStyle=terrain;c.strokeStyle="#3b495a";c.lineWidth=2.6;
    for(const feature of land.features){
      c.beginPath();
      for(const ring of feature.geometry.coordinates){
        ring.forEach(([lon,lat],i)=>{
          const x=(lon+180)*width/360,y=(90-lat)*height/180;
          if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
        });
        c.closePath();
      }
      c.fill("evenodd"); c.stroke();
    }
    c.strokeStyle="#def4e330";c.lineWidth=.9;
    for(let x=0;x<width;x+=width/12){c.beginPath();c.moveTo(x,0);c.lineTo(x,height);c.stroke();}
    for(let y=height/12;y<height;y+=height/12){c.beginPath();c.moveTo(0,y);c.lineTo(width,y);c.stroke();}
  });
}

function ring(parent:T.Group,radius:number,thickness:number,color:string,opacity=1){
  return mesh(parent,new T.TorusGeometry(radius,thickness,8,100),new T.MeshBasicMaterial({
    color, transparent:opacity<1, opacity, depthWrite:false, toneMapped:false,
  }));
}
const box=(p:T.Group,w:number,h:number,d:number,color:string,x=0,y=0,z=0)=>
  mesh(p,new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.83}),x,y,z);

export function buildTonga(){
  const group=new T.Group(), volcano=new T.Group(), orbit=new T.Group(), station=new T.Group();
  group.add(volcano,orbit,station);
  const sun=new T.DirectionalLight("#ffe9d4",2.5); sun.position.set(-6,8,6);
  const fill = new T.HemisphereLight("#c0dce2", "#5b4e6d", 1.7);
  group.add(sun,fill);
  const eruption = buildEruption(volcano);
  // Keep the orbit star field from the original cut.
  const rand = rng(1085468245);

  const R=2.48;
  const globe=mesh(orbit,new T.SphereGeometry(R,76,48),new T.MeshStandardMaterial({map:mapTexture(),roughness:1}));
  const halo=mesh(orbit,new T.SphereGeometry(R*1.039,48,32),new T.ShaderMaterial({
    side:T.BackSide, transparent:true,depthWrite:false,
    uniforms:{},
    vertexShader:"varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal); v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
    fragmentShader:"varying vec3 n; varying vec3 v; void main(){float a=pow(1.-abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(.40,.77,.91,a*.65);}",
  }));
  halo.renderOrder=2;
  const marker=mesh(orbit,new T.IcosahedronGeometry(.089,2),new T.MeshBasicMaterial({color:"#ffd38c",toneMapped:false}));
  marker.position.copy(source).multiplyScalar(R+.07);
  const sourceHalo=ring(orbit,.13,.012,"#ffd38c",.82);
  sourceHalo.position.copy(source).multiplyScalar(R+.085);
  const normal=new T.Vector3(0,0,1);
  sourceHalo.quaternion.setFromUnitVectors(normal,source);
  const rings=["#ffdd9c","#a8e4dc","#e5efb1"].map((color,i)=>ring(orbit,1,.022-i*.004,color,.83-i*.17));
  const stars=new T.BufferGeometry();
  const positions=[];
  for(let i=0;i<550;i++){
    const p=location(90-180*rand(),360*rand()).multiplyScalar(28+rand()*15);
    positions.push(p.x,p.y,p.z);
  }
  stars.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  orbit.add(new T.Points(stars,new T.PointsMaterial({size:.033,color:"#cedeef",transparent:true,opacity:.76,sizeAttenuation:true})));

  const satellite=new T.Group(); orbit.add(satellite);
  box(satellite,.67,.48,.52,"#dfb16d");
  box(satellite,.78,.11,.38,"#abbac6");
  for(const sign of [-1,1]){
    box(satellite,.97,.54,.074,"#416a9b",sign*.88,.02,0);
    for(let i=0;i<5;i++)box(satellite,.016,.52,.084,"#97c5cf",sign*.88+(i-2)*.18,.02,0);
    box(satellite,.97,.02,.087,"#97c5cf",sign*.88,.02,0);
  }
  const dish=mesh(satellite,new T.SphereGeometry(.26,20,10,0,Math.PI*2,0,Math.PI/2),new T.MeshStandardMaterial({color:"#d7dace",side:T.DoubleSide}),0,.35,.05);
  dish.scale.y=.63;dish.rotation.x=-.6;
  box(satellite,.045,.43,.045,"#d2b8a1",0,.42,.02);
  const swathMat=new T.MeshBasicMaterial({color:"#91e0d2",transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false});
  const swath=mesh(orbit,new T.ConeGeometry(.75,2.7,32,1,true),swathMat);

  const consoleGroup=new T.Group();station.add(consoleGroup);
  box(consoleGroup,7,.3,2.22,"#656674",0,1.02,0);
  box(consoleGroup,6.7,1.11,1.8,"#413b56",0,.39,0);
  box(consoleGroup,6.64,.14,1.88,"#8c8391",0,.71,.12);
  box(station,13,.26,8,"#625464",0,-.52,0);
  box(station,13,6,.42,"#55556d",0,2.3,-2.7);
  for(let i=0;i<9;i++)box(station,.11,5.6,.12,"#6b6e83",(i-4)*1.42,2.2,-2.42);
  const plots=texture(900,540,()=>{});
  const display=card(station,plots,3.32,1.99);
  display.position.set(.95,2.42,.15);
  box(station,3.54,2.19,.26,"#353140",.95,2.42,-.01);
  box(station,1.09,.4,.24,"#757989",.95,1.25,.01);

  const outfit:Outfit={jacket:"#696290",pants:"#4c5f73",hat:"hair",hair:"#473547",
    skin:"#bc8677",boots:"#403344",buttons:"#d0b2bd"};
  const operatorMap=texture(600,860,()=>{});
  const operator=card(station,operatorMap,1.74,2.5);
  operator.position.set(-1.73,.84,1.42);
  const lamp=new T.PointLight("#f9d290",19,5);lamp.position.set(-3,3.4,1.5);station.add(lamp);
  const cool=new T.PointLight("#8fe5e7",7,5);cool.position.set(.8,2.25,.81);station.add(cool);
  const panel=new T.MeshBasicMaterial({color:"#8bccb8"});
  for(let i=0;i<5;i++)mesh(consoleGroup,new T.SphereGeometry(.037,9,7),panel,.03+i*.16,1.196,.79);

  const track=(angle:number, azimuth:number)=>source.clone().multiplyScalar(Math.cos(angle)).addScaledVector(
    east.clone().multiplyScalar(Math.cos(azimuth)).addScaledVector(north,Math.sin(azimuth)),Math.sin(angle),
  );
  const plot=(t:number)=>{
    const c=plots.image.getContext("2d") as CanvasRenderingContext2D;
    c.fillStyle="#26394e";c.fillRect(0,0,900,540);
    c.strokeStyle="#41626b";c.lineWidth=2;
    for(let x=56;x<867;x+=65){c.beginPath();c.moveTo(x,105);c.lineTo(x,491);c.stroke();}
    for(let y=107;y<491;y+=55){c.beginPath();c.moveTo(55,y);c.lineTo(850,y);c.stroke();}
    c.fillStyle="#d1eee0";c.font="bold 41px Arial";c.fillText("AIR PRESSURE",55,74);
    c.strokeStyle="#93e5cc";c.lineWidth=5;c.beginPath();
    const drift=204+380*(t%1);
    for(let x=55;x<851;x+=3){
      const d=(x-drift)/34;
      const y=306+7*Math.sin(x*.047)+4*Math.sin(x*.13)-125*Math.exp(-d*d)*Math.sin(d*1.7+1.16);
      if(x===55)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.stroke();plots.needsUpdate=true;
  };

  return{group,pose(f:number,camera:T.PerspectiveCamera,scene:T.Scene){
    const {key,age,u}=shotAt(f,[...order],timing);
    const onGround=key==="blast",groundInstruments=key==="barometers";
    volcano.visible=onGround;station.visible=groundInstruments;orbit.visible=!onGround&&!groundInstruments;
    scene.background = new T.Color(groundInstruments ? "#514a66" : "#151d35");
    sun.visible = fill.visible = !onGround;
    scene.fog = onGround ? new T.Fog("#c3dbdf", 20, 68) : null;
    if (onGround) return eruption(age, u, timing.events.blast, camera);
    if(groundInstruments){
      const c=operatorMap.image.getContext("2d") as CanvasRenderingContext2D;
      c.clearRect(0,0,600,860);c.save();c.translate(0,-145);
      bodyFront(new Pen(c),outfit,{mode:"stand",seed:37,expr:u>.34?"smile":"neutral",facing:1,
        look:1,headTilt:5,blink:f%159<3,...(u>.23&&u<.79?{wave:.13}:{})});
      c.restore();operatorMap.needsUpdate=true;
      plot(u*1.52);
      aim(camera,[.24+u*.65,3.45,14.25-u*.84],[.02,1.91,.1]);
      return {focus:camera.position.z,blur:2.6};
    }
    satellite.visible=key==="satellite";swath.visible=satellite.visible;
    let progress=0,viewAngle=0,azimuth=.61,dist=15.3;
    switch(key){
      case "globe": progress=.12+.92*u;viewAngle=.23+u*.34;dist=8.55+6.74*ramp(u,0,.68);break;
      case "pulse": progress=.93+2.48*u;viewAngle=.83+u*1.02;dist=15.0;break;
      case "speed": progress=3.39+1.69*u;viewAngle=2.51+u*.69;azimuth=.95;dist=14.6;break;
      case "satellite": progress=5.04+.91*u;viewAngle=.26+.39*u;dist=16.55;break;
      case "returns": progress=returnFrontAngle(u);viewAngle=1.39+2.8*u;dist=15.15;break;
      default: progress=returnFrontAngle(1)+1.62*u;viewAngle=.48+.44*u;dist=15.0+1.06*u;
    }
    rings.forEach((wave,i)=>{
      const angle=progress-i*.135;
      wave.visible=angle>.025;
      const cos=Math.cos(angle),sin=Math.sin(angle);
      wave.position.copy(source).multiplyScalar((R+.034+i*.006)*cos);
      wave.quaternion.setFromUnitVectors(normal,source);
      wave.scale.setScalar(Math.max(.05,Math.abs(sin)*(R+.048)));
    });
    sourceHalo.scale.setScalar(1+.25*Math.sin(f*.18));
    globe.rotation.y=0;
    const view=track(viewAngle,azimuth);
    const pos=view.clone().multiplyScalar(dist);
    if(satellite.visible){
      const satelliteDir=track(.72+.24*u,1.86);
      satellite.position.copy(satelliteDir).multiplyScalar(3.98);
      satellite.rotation.set(.32+.23*u,.52,-.31+.38*u);
      swath.position.copy(satelliteDir).multiplyScalar(3.14);
      swath.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),satelliteDir);
      swath.scale.y=.63;
    }
    aim(camera,[pos.x,pos.y,pos.z],[0,-.10,0],.055*Math.sin(viewAngle));
    return {focus:dist-1.25,blur:1.1};
  }};
}
