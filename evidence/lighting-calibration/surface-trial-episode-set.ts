import * as THREE from 'three';
import {NOINK} from '../videos/bridge/ink';
import {Batch,buildHouse} from '../videos/bridge/build';
import {ctex, rep, beam} from '../videos/bridge/paint';
import {SurfaceReflection} from './surface-reflection';

export type BellFinish='paint'|'specular'|'static'|'moving';
export class EpisodeSet {
  private bell:THREE.Mesh;
  private cloth=new THREE.Group();
  private valance=new THREE.Group();
  private roller=new THREE.Group();
  private arms:THREE.Mesh[]=[];
  private extension=.12;
  private awningWeave?:THREE.Texture;
  private surfaceMaps:THREE.Texture[]=[];
  private probe?:SurfaceReflection;
  private filter?:THREE.PMREMGenerator;
  private center=new THREE.Vector3();

  constructor(parent:THREE.Group, renderer:THREE.WebGLRenderer, private finish:BellFinish='moving', developed=false) {
    const std=(color:string,roughness=.72,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
    const blue=std('#219eae',.28,.16), tire=std('#252f33',.90),rim=std('#a5b5b8',.26,.35);
    const rubber=tire.clone();
    if (developed) {
      const tread=ctex('treadHeight',64,64,g=>{
        g.fillStyle='#dddddd';g.fillRect(0,0,64,64);
        g.strokeStyle='#303030';g.lineWidth=3;
        g.beginPath();g.moveTo(25,15);g.lineTo(39,32);g.lineTo(25,49);g.stroke();
      });
      tread.colorSpace=THREE.NoColorSpace;
      rubber.bumpMap=rep(tread,74,1);rubber.bumpScale=.0024;
      this.surfaceMaps.push(rubber.bumpMap);
    }
    const saddle=std('#975936',.61),cream=std('#ffedbf',.68),timber=std('#af7952',.82);
    const berry=std('#cf392f',.75),green=std('#73917a'),board=std('#799b82');
    const mesh=(g:THREE.BufferGeometry,m:THREE.Material,p:THREE.Object3D=parent)=>{
      const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o;
    };
    const box=(x:number,y:number,z:number,a:number,b:number,c:number,mat:THREE.Material,p:THREE.Object3D=parent)=>{
      const o=mesh(new THREE.BoxGeometry(a,b,c),mat,p);o.position.set(x,y,z);return o;};
    const rod=(a:number[],b:number[],radius:number,mat:THREE.Material,p:THREE.Object3D=parent)=>{
      const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),line=to.clone().sub(from);
      const o=mesh(new THREE.CylinderGeometry(radius,radius,line.length(),12),mat,p);
      o.position.copy(from).lerp(to,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),line.normalize());return o;};
    const oval=(x:number,y:number,z:number,a:number,b:number,c:number,mat:THREE.Material,p:THREE.Object3D=parent)=>{
      const o=mesh(new THREE.SphereGeometry(1,20,14),mat,p);o.scale.set(a,b,c);o.position.set(x,y,z);return o;};
    // The front wheel, fork and bell share the same steering column.
    for(const x of [-.64,.64]){
      for(const [r,t,mat] of [[.33,.033,developed?rubber:tire],[.302,.014,rim]] as const){
        const o=mesh(new THREE.TorusGeometry(r,t,10,64),mat);o.position.set(x,.365,0);o.layers.set(NOINK);}
      for(let n=0;n<16;n++){
        const a=n*Math.PI/8;rod([x,.365,.007],[x+.30*Math.cos(a),.365+.30*Math.sin(a),0],.0027,rim).layers.set(NOINK);}
      rod([x,.365,-.055],[x,.365,.055],.033,rim);
    }
    for(const z of [-.041,.041]){
      rod([-.64,.365,0],[-.04,.34,z],.019,blue);rod([-.64,.365,0],[-.20,.82,z],.017,blue);
      rod([.64,.365,z],[.46,.92,z],.022,blue);}
    rod([-.04,.34,0],[-.22,.89,0],.034,blue);rod([-.04,.34,0],[.45,.86,0],.04,blue);
    rod([-.21,.81,0],[.46,.87,0],.029,blue);rod([-.22,.85,0],[-.25,.98,0],.023,rim);
    if (developed) {
      const plan=new THREE.Shape();
      plan.moveTo(-.151,0);
      plan.bezierCurveTo(-.153,.082,-.105,.085,-.052,.066);
      plan.bezierCurveTo(.004,.047,.016,.025,.106,.029);
      plan.bezierCurveTo(.161,.030,.163,-.030,.106,-.029);
      plan.bezierCurveTo(.016,-.025,.004,-.047,-.052,-.066);
      plan.bezierCurveTo(-.105,-.085,-.153,-.082,-.151,0);
      const pad=mesh(new THREE.ExtrudeGeometry(plan,{depth:.016,curveSegments:12,bevelThickness:.011,bevelSize:.010,bevelSegments:3}),saddle);
      pad.rotation.x=-Math.PI/2;pad.position.set(-.25,.983,0);
      for (const z of [-.025,.025]){
        rod([-.35,.979,z],[-.255,.962,z],.005,tire);
        rod([-.255,.962,z],[-.143,.98,z*.65],.005,tire);
      }
      box(-.25,.963,0,.037,.014,.073,rim);
    } else {
      oval(-.25,.985,0,.142,.041,.077,saddle);
    }
    rod([.46,.88,0],[.48,1.09,0],.027,rim);
    rod([.48,1.09,-.24],[.48,1.09,.25],.019,rim);
    for(const sign of [-1,1]) {
      rod([.48,1.09,sign*.20],[.42,1.095,sign*.32],.026,tire);
      rod([-.04,.34,sign*.062],[-.04+sign*.095,.34-sign*.083,sign*.07],.013,rim);
      box(-.04+sign*.095,.34-sign*.083,sign*.109,.087,.02,.082,tire);
    }
    rod([-.09,.36,0],[-.27,.012,-.15],.012,rim);
    const bellMat=finish==='paint'?new THREE.MeshLambertMaterial({color:'#c9ced4'}):std('#e5e8ec',.10,.94);
    this.bell=mesh(new THREE.SphereGeometry(.072,56,32,0,2*Math.PI,0,Math.PI*.54),bellMat);
    this.bell.position.set(.50,1.132,.138);this.bell.layers.set(NOINK);
    const collar=mesh(new THREE.CylinderGeometry(.071,.054,.026,44),tire);
    collar.position.set(.5,1.116,.138);collar.layers.set(NOINK);
    rod([.51,1.119,.18],[.549,1.13,.227],.006,rim);
    oval(.552,1.131,.23,.019,.008,.012,tire);
    if(finish==='static'||finish==='moving'){
      this.filter=new THREE.PMREMGenerator(renderer);
      this.probe=new SurfaceReflection(this.filter);
    }
    // Small timber fruit kiosk, canvas roller and front frame.
    const pavement=std('#d0c2a7');
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const paint=canvas.getContext('2d')!;const grain=paint.createImageData(128,128);
    for(let i=0;i<128*128;i++){
      const n=Math.sin(i*17.13+3.1)*8124.68,code=224+Math.floor(28*(n-Math.floor(n)));
      grain.data.set([code,code,code,255],i*4);
    }
    paint.putImageData(grain,0,0);paint.strokeStyle='#a7a09a';paint.lineWidth=1.1;
    paint.strokeRect(.5,.5,127,127);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(16,11);pavement.map=map;
    box(0,-.015,0,14,.03,9,pavement).layers.set(NOINK);
    box(0,-.082,0,90,.060,90,std('#84a45f')).layers.set(NOINK);
    // Continue the market square across the visible street, including the reverse view in the bell.
    box(0,-.055,6.1,40,.040,3.20,std('#9a9994')).layers.set(NOINK);
    box(0,-.034,4.48,14,.065,.10,std('#c7bdaa')).layers.set(NOINK);
    box(0,-.054,8.38,30,.085,1.40,std('#c4b599')).layers.set(NOINK);
    box(0,.94,-1.95,3.12,1.88,.12,board);
    for(const x of [-1.52,1.52]) box(x,1.13,-1.65,.086,2.26,.10,timber);
    box(0,1.90,-1.82,3.18,.18,.38,cream);box(0,.49,-1.31,2.68,.89,.59,board);
    for(let i=0;i<12;i++)box(-1.22+i*.224,.48,-1.002,.214,.83,.026, i%3?board:green);
    box(0,.97,-1.30,2.89,.10,.88,timber);
    const fruits=['#e65736','#ed962d','#81aa45'].map(c=>std(c,.39));
    for(let k=0;k<3;k++){
      const cx=(k-1)*.85;
      box(cx,1.06,-1.18,.77,.13,.50,timber);
      for(let i=0;i<5;i++)for(let j=0;j<3;j++){
        const x=cx+(i-2)*.137+(j%2)*.014,z=-1.17+(j-1)*.139;
        const lift=.012*Math.sin(3*i+j);
        oval(x+.01*Math.sin(2*i+j),1.162+lift,z,.068,.074,.070,fruits[k]);
        if((i+j)%3===0)rod([x,1.23+lift,z],[x+.008,1.244+lift,z+.003],.003,green);}
      for(const z of [-1.46,-.91])box(cx,1.13,z,.80,.075,.028,cream);
    }
    const canopy=[berry,cream].map(m=>m.clone());
    const hem=[berry,cream].map(m=>m.clone());
    if (developed) {
      const weave=ctex('marketCanvasDetail',128,128,(g,r)=>{
        g.fillStyle='#fafafa';g.fillRect(0,0,128,128);
        for(let x=0;x<128;x+=4){g.fillStyle='rgba(28,24,20,'+(.02+.08*r())+')';g.fillRect(x,0,1,128);}
        for(let y=0;y<128;y+=6){g.fillStyle='rgba(40,34,26,'+(.035+.07*r())+')';g.fillRect(0,y,128,1);}
      });
      this.awningWeave=rep(weave,1.6,1.6);
      const valanceWeave=rep(weave,1.6,.42);
      this.surfaceMaps.push(this.awningWeave,valanceWeave);
      for(const mat of canopy){mat.map=this.awningWeave;mat.roughness=.84;}
      for(const mat of hem){mat.map=valanceWeave;mat.roughness=.84;}
      timber.map=beam();timber.color.set('#f3dec2');timber.roughness=.8;
    }
    parent.add(this.cloth,this.valance,this.roller);
    this.cloth.position.set(0,2.22,-1.76);
    this.cloth.rotation.x=.205;
    for(let i=0;i<7;i++){
      const x=(i-3)*.443,mat=i%2?cream:berry,clothFinish=developed?canopy[i%2]:mat,hemFinish=developed?hem[i%2]:mat;
      box(x,0,.5,.4433,.018,1,clothFinish,this.cloth).layers.set(NOINK);
      box(x,-.063,0,.4433,.126,.023,hemFinish,this.valance).layers.set(NOINK);
      const part=mesh(new THREE.CylinderGeometry(.064,.064,.4433,24),mat,this.roller);
      part.position.x=x;part.rotation.z=Math.PI/2;part.layers.set(NOINK);
    }
    this.roller.position.copy(this.cloth.position);
    for(const x of [-1.48,1.48]) {
      const arm=mesh(new THREE.CylinderGeometry(.017,.017,1,12),rim);
      arm.position.x=x;this.arms.push(arm);}
    // Long-view anchors for parallax and for the opposite side of the bell.
    const buildings=new Batch();
    for(const [x,z,yaw,style] of [[-5.8,-4,.12,2],[5.8,-5,-.3,4],[-7.2,6,2.2,1],[6.1,5.5,-2.4,5]]){
      buildHouse(buildings,x,z,yaw,3.8,3.4,2.55,style,-.045);}
    buildings.build(parent);
    const bark=std('#73583d'),leaves=['#679447','#83ae56','#4d804a'].map(c=>std(c));
    for(let i=0;i<15;i++){
      const a=i*2.399,r=7+(i%4)*1.1,x=r*Math.cos(a),z=r*Math.sin(a);
      rod([x,0,z],[x,2.0,z],.12,bark);
      for(let k=0;k<3;k++)oval(x+.45*Math.cos(a+2*k),2.15+.18*k,z+.44*Math.sin(a+2*k),1.02,.92,1.02,leaves[(i+k)%3]).layers.set(NOINK);
    }
  }

  private open(amount:number) {
    const length=.40+2.53*amount;this.cloth.scale.z=length;
    this.awningWeave?.repeat.set(1.6,length/.28);
    const end=new THREE.Vector3(0,2.22-length*Math.sin(.205),-1.76+length*Math.cos(.205));
    this.valance.position.copy(end);
    for(const arm of this.arms) {
      const x=arm.position.x,start=new THREE.Vector3(x,1.75,-1.64),tip=end.clone();tip.x=x;
      const line=tip.clone().sub(start);arm.position.copy(start).lerp(tip,.5);arm.scale.y=line.length();
      arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),line.normalize());
    }
  }

  update(frame:number,events:Record<string,number>,_support:THREE.Vector3) {
    this.extension=.1+.40*THREE.MathUtils.smoothstep(frame,0,events.bell)+.50*THREE.MathUtils.smoothstep(frame,events.look,events.open);
    this.open(this.extension);
  }

  reflect(gl:THREE.WebGLRenderer,scene:THREE.Scene) {
    if(!this.probe || !this.bell.parent?.parent) return;
    const fixed=this.finish==='static';
    if(fixed)this.open(.1);
    try{
      this.bell.getWorldPosition(this.center);
      const map=this.probe.capture(gl,scene,this.center,[this.bell],fixed?0:this.extension);
      const material=this.bell.material as THREE.MeshStandardMaterial;
      if(material.envMap!==map){material.envMap=map;material.needsUpdate=true;}
    }finally{if(fixed)this.open(this.extension);}
  }
  dispose(){for(const map of this.surfaceMaps)map.dispose();this.probe?.dispose();this.filter?.dispose();}
}
