import * as THREE from 'three';
import {HumanWalker} from '../../scripts/human-walker';
import {FISHERMAN_OUTFIT} from '../../assets/remotion-starter/src/videos/bridge/fisherman';
export const walkDistance=(frame:number)=>Math.max(0,frame)/30*.75;
export class WorldInteraction {
 private walker:HumanWalker;
 constructor(root:THREE.Group){this.walker=new HumanWalker(root,FISHERMAN_OUTFIT);}
 update(frame:number,camera:THREE.PerspectiveCamera){const distance=walkDistance(frame);this.walker.update(frame,distance,[0,6,-18-distance],Math.PI/2,camera);}
}
