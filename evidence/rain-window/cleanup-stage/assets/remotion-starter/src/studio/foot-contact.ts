import * as THREE from 'three';
import {DecalGeometry} from 'three/examples/jsm/geometries/DecalGeometry.js';
import {blobMaterial} from '../videos/bridge/cardshade';
import {NOINK} from '../videos/bridge/ink';
import {Pen,fxContact} from '../videos/bridge/toon';

function makeTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  fxContact(new Pen(canvas.getContext('2d')!), '#8a8280');
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.generateMipmaps=false;
  texture.minFilter=THREE.LinearFilter;
  return texture;
}
let texture:THREE.CanvasTexture|undefined;

// Pass the set after its animated transforms have been applied for this frame.
export function supportReceivers(root:THREE.Group) {
  root.updateWorldMatrix(true,true);
  const surfaces:THREE.Mesh[]=[];
  root.traverseVisible(object=>{
    const mesh=object as THREE.Mesh;
    if(mesh.isMesh && mesh.receiveShadow && !mesh.customDepthMaterial) surfaces.push(mesh);
  });
  return surfaces;
}

export class FootContact {
  readonly mesh:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  private ray=new THREE.Raycaster();
  constructor(private parent:THREE.Group) {
    // A visible floor can receive contact shading even when its own edges are excluded from ink.
    this.ray.layers.enable(NOINK);
    const material=blobMaterial(texture ??= makeTexture());
    // Multiply the receiver color without making its covered pixels transparent.
    material.blendSrcAlpha=THREE.ZeroFactor;
    material.blendDstAlpha=THREE.OneFactor;
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb = mix(vec3(1.0), diffuseColor.rgb, opacity);');
    };
    this.mesh=new THREE.Mesh(new THREE.BufferGeometry(),material);
    this.mesh.name='Foot contact';
    this.mesh.visible=false;
    this.mesh.layers.set(NOINK);
    this.mesh.renderOrder=.5;
    parent.add(this.mesh);
  }

  update(heel:THREE.Vector3,toe:THREE.Vector3,radius:number,surfaces:THREE.Mesh[]) {
    const sole=heel.clone().lerp(toe,.5);
    const length=heel.distanceTo(toe)+2*radius;
    const reach=length*.8;
    this.ray.set(sole.clone().add(new THREE.Vector3(0,radius,0)),new THREE.Vector3(0,-1,0));
    this.ray.far=reach+2*radius;
    this.mesh.visible=false;
    for(const hit of this.ray.intersectObjects(surfaces,false)) {
      if(!hit.face) continue;
      const surface=hit.object as THREE.Mesh;
      const normal=hit.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(surface.matrixWorld));
      if(normal.y<=.3) continue;
      const lift=Math.max(0,sole.y-hit.point.y-radius);
      const fade=1-THREE.MathUtils.smoothstep(lift,0,reach);
      if(fade<=0) return;
      const axis=toe.clone().sub(heel).projectOnPlane(normal).normalize();
      if(axis.lengthSq()<.5) return;
      const basis=new THREE.Matrix4().makeBasis(axis,normal.clone().cross(axis),normal);
      const size=new THREE.Vector3(length*1.65+lift,radius*7+lift,.002);
      // Clip to the receiver triangles so the footprint stops at an exposed edge.
      const clipped=new DecalGeometry(surface,hit.point,new THREE.Euler().setFromRotationMatrix(basis),size);
      clipped.applyMatrix4(this.parent.matrixWorld.clone().invert());
      this.mesh.geometry.dispose();
      this.mesh.geometry=clipped;
      this.mesh.material.opacity=.74*fade;
      this.mesh.visible=true;
      return;
    }
  }
}
