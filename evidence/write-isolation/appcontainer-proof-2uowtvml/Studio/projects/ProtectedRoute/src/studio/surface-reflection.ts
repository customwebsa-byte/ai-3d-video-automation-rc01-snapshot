import * as THREE from 'three';
import {NOINK} from '../videos/bridge/ink';

/** Captures incident light at one surface. Share the PMREM generator across a set's probes. */
export class SurfaceReflection {
  private readonly cube:THREE.WebGLCubeRenderTarget;
  private readonly camera:THREE.CubeCamera;
  private filtered?:THREE.WebGLRenderTarget;
  private state?:number;

  constructor(private readonly filter:THREE.PMREMGenerator, resolution=128, far=600) {
    this.cube=new THREE.WebGLCubeRenderTarget(resolution,{type:THREE.HalfFloatType});
    this.camera=new THREE.CubeCamera(.015,far,this.cube);
    this.camera.layers.enable(NOINK);
  }

  /** Change state when nearby geometry or light changes. Moving the main camera alone reuses the map. */
  capture(gl:THREE.WebGLRenderer, scene:THREE.Scene, center:THREE.Vector3,
          consumers:THREE.Object3D[], state:number):THREE.Texture {
    if(this.filtered && this.state===state && this.camera.position.equals(center)) return this.filtered.texture;
    const visibility=consumers.map(object=>object.visible);
    const previous=gl.getRenderTarget(), face=gl.getActiveCubeFace(), mip=gl.getActiveMipmapLevel();
    this.state=undefined;
    this.camera.position.copy(center);
    try {
      consumers.forEach(object=>{object.visible=false;});
      this.camera.update(gl,scene);
      this.filtered=this.filter.fromCubemap(this.cube.texture,this.filtered);
      this.state=state;
      return this.filtered.texture;
    } finally {
      consumers.forEach((object,i)=>{object.visible=visibility[i];});
      gl.setRenderTarget(previous,face,mip);
    }
  }

  dispose() {
    this.filtered?.dispose();
    this.filtered=undefined;
    this.cube.dispose();
    this.state=undefined;
  }
}
