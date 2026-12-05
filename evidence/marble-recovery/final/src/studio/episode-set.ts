import * as THREE from 'three';

export class EpisodeSet {
  private ball = new THREE.Group();
  private chime = new THREE.Group();

  constructor(parent: THREE.Group, _layoutExample: boolean) {
    const wood = new THREE.MeshStandardMaterial({color:'#81593c', roughness:.78});
    const teal = new THREE.MeshStandardMaterial({color:'#2a5d60', roughness:.63});
    const brass = new THREE.MeshStandardMaterial({color:'#d7a251', roughness:.27, metalness:.36});
    function box(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material) {
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
      mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
    }
    box(12,.14,9,0,-.08,0,wood);
    box(2.8,.10,.59,-.33,.88,0,teal).rotation.z=-.12;
    for (const z of [-.22,.22]) box(2.8,.07,.045,-.33,.96,z,brass).rotation.z=-.12;
    for (const x of [-1.48,.78]) box(.16,.9,.4,x,.45,0,wood);
    box(.14,2.42,.14,.83,1.21,-.40,teal);
    box(.14,.14,.72,.83,2.36,-.13,teal);
    parent.add(this.chime,this.ball);
    this.chime.position.set(.83,2.30,0);
    const cord=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.25,8),wood);
    cord.position.y=-.13;this.chime.add(cord);
    const profile=[[.053,0],[.076,.02],[.064,.065],[.064,1.10],[.045,1.12]];
    const tube=new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),32),brass);
    tube.position.y=-1.37;tube.castShadow=true;this.chime.add(tube);
    const sphere=new THREE.Mesh(new THREE.SphereGeometry(.14,32,24),
      new THREE.MeshStandardMaterial({color:'#b84834',roughness:.24,metalness:.08}));
    sphere.castShadow=true;this.ball.add(sphere);
    const stripe=new THREE.Mesh(new THREE.TorusGeometry(.138,.009,8,48),
      new THREE.MeshStandardMaterial({color:'#ffe0a0',roughness:.3}));
    stripe.rotation.y=.55;this.ball.add(stripe);
    for(let i=-3;i<=3;i++) {
      box(.045,3,.05,i*.58,1.5,-2.4,teal);
      box(.53,2.93,.05,i*.58+.28,1.49,-2.45,
        new THREE.MeshStandardMaterial({color:i%2?'#a7bbb0':'#b1c2b7',roughness:.78}));
    }
  }

  update(frame:number, events:Record<string,number>, _support:THREE.Vector3) {
    const t=Math.min(1,frame/Math.max(1,events.strike));
    const elapsed=Math.max(0,(frame-events.strike)/30);
    const impactX=.83-.075-.14;
    const x=-1.52+(impactX+1.52)*t*t-.14*(1-Math.exp(-elapsed*6));
    this.ball.position.set(x,1.075-(x+.33)*Math.tan(.12),0);
    this.ball.rotation.z=-(x+1.52)/.14;
    this.chime.rotation.z=.15*Math.exp(-elapsed*2.8)*Math.sin(12*elapsed);
  }
}
