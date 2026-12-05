import * as T from "three";
import {NOINK} from "../../../../assets/remotion-starter/src/videos/bridge/ink";
import {aim, ease, mesh, mix, ramp, rng, texture} from "../../../shared-cartoon/scene";
import type {PortraitLook} from "../../../shared-cartoon/Portrait";

export const eruptionLook: PortraitLook = {
  shadows: true,
  bloom: 0.48,
  grade: {
    ky: [0, 0.084, 0.265, 0.548, 0.803, 0.935, 1],
    sat: [1.0, 1.14, 1.07],
    tintS: [0.013, 0.002], tintM: [0, 0], tintH: [-0.006, 0.006],
    vig: [0.055, 0.52],
  },
};

function backdrop(parent: T.Group) {
  const sky = mesh(parent, new T.SphereGeometry(86, 32, 20), new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      upper: {value: new T.Color("#3179ca")},
      horizon: {value: new T.Color("#c9e2e9")},
      cloud: {value: new T.Color("#f4ede0")},
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 upper, horizon, cloud;
      varying vec3 ray;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(ray);
        vec3 color = mix(horizon, upper, smoothstep(-0.03, 0.27, d.y));
        vec2 p = vec2(atan(d.x, d.z) * 10.0, d.y * 31.0);
        float texture = noise(p) * 0.65 + noise(p * 2.16) * 0.23 + noise(p * 4.3) * 0.12;
        float clouds = smoothstep(0.59, 0.70, texture) * smoothstep(0.0, 0.11, d.y);
        color = mix(color, cloud, clouds * 0.74);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  }));
  sky.layers.set(NOINK);
  sky.renderOrder = -100;
  return sky;
}

function seaSurface(parent: T.Group) {
  const chance = rng(502);
  const waterMap = texture(768, 768, (c) => {
    c.fillStyle = "#388aa4";
    c.fillRect(0, 0, 768, 768);
    for (let i = 0; i < 3600; i++) {
      const x = chance() * 768, y = chance() * 768;
      const length = 6 + chance() * 63;
      c.fillStyle = i % 4 ? "#23608432" : "#b4ecea55";
      c.beginPath();
      c.moveTo(x - length / 2, y);
      c.quadraticCurveTo(x, y - 4 * chance(), x + length / 2, y);
      c.quadraticCurveTo(x, y + 1 + chance() * 2, x - length / 2, y);
      c.fill();
    }
  });
  waterMap.wrapS = waterMap.wrapT = T.RepeatWrapping;
  waterMap.repeat.set(6, 9);
  const water = mesh(parent, new T.PlaneGeometry(180, 180), new T.MeshStandardMaterial({
    map: waterMap, roughness: 0.54, metalness: 0.12,
  }), 0, -0.075);
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  water.layers.set(NOINK);
  return waterMap;
}

function crater(parent: T.Group) {
  const chance = rng(184);
  const sides = 56;
  const form = [[2.45,-0.04], [1.92,0.26], [1.22,0.62], [0.64,1.06], [0.39,1.02], [0.23,0.73]];
  const palette = ["#575362", "#675159", "#785657", "#684c4d", "#342933", "#302331"].map(c => new T.Color(c));
  const vertices: number[] = [], colors: number[] = [], faces: number[] = [];
  const ridge = Array.from({length: sides}, () => chance() - 0.5);
  form.forEach(([radius, elevation], band) => {
    ridge.forEach((variation, i) => {
      const a = i * 2 * Math.PI / sides;
      const r = radius * (1 + 0.11 * Math.sin(a * 3 + 0.8) + 0.13 * variation);
      vertices.push(Math.cos(a) * r, elevation + variation * (band === 0 ? 0.045 : 0.20), Math.sin(a) * r * 0.78);
      const color = palette[band].clone().multiplyScalar(0.91 + variation * 0.24 + chance() * 0.20);
      colors.push(color.r, color.g, color.b);
      if (band === 0) return;
      const first = (band - 1) * sides + i, next = (band - 1) * sides + (i + 1) % sides;
      faces.push(first, first + sides, next, next, first + sides, next + sides);
    });
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const island = mesh(parent, geometry, new T.MeshStandardMaterial({
    vertexColors: true, roughness: 0.94, flatShading: true, side: T.DoubleSide,
  }));
  island.castShadow = island.receiveShadow = true;
  return island;
}

function puffTexture(seed: number) {
  return texture(192, 192, (c) => {
    const random = rng(seed);
    const grid = Array.from({length: 25 * 25}, random);
    const noise = (x: number,y: number) => {
      const i = Math.floor(x), j = Math.floor(y);
      const u = ease(x - i), v = ease(y - j);
      return mix(mix(grid[j * 25 + i], grid[j * 25 + i + 1], u),
        mix(grid[(j + 1) * 25 + i], grid[(j + 1) * 25 + i + 1], u), v);
    };
    const data = c.createImageData(192,192);
    for (let y=0; y<192; y++) for (let x=0; x<192; x++) {
      const u = x / 192, v = y / 192;
      const n = noise(u * 6, v * 6) * 0.65 + noise(u * 20, v * 20) * 0.35;
      const d = Math.hypot((u - 0.5) * 2.32, (v - 0.5) * 2.21);
      const alpha = ramp(1 - d + (n - 0.53) * 0.49, 0, 0.42);
      const shade = Math.round(255 * (0.68 + n * 0.23 + (1 - v) * 0.085));
      const i = (y * 192 + x) * 4;
      data.data.set([shade, shade, shade, Math.round(255 * alpha)], i);
    }
    c.putImageData(data,0,0);
  });
}

export function buildEruption(parent: T.Group) {
  const sky = backdrop(parent);
  const water = seaSurface(parent);
  crater(parent);
  const sun = new T.DirectionalLight("#fff1d2", 2.6);
  sun.position.set(-7, 9, 1.5);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -5, right: 5, bottom: -5, top: 5, near: 0.5, far: 23});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.0003;
  parent.add(sun, new T.HemisphereLight("#c1e5ff", "#594f76", 1.5));

  const blast = new T.PointLight("#ff9850", 0, 9, 2);
  blast.position.set(0, 1.37, 0.24);
  parent.add(blast);
  const maps = Array.from({length: 6}, (_, i) => puffTexture(137 + i * 19));
  const warm = new T.Color("#ffb268");
  const hot = new T.Color("#fff0be");
  const flash = new T.Sprite(new T.SpriteMaterial({
    map: maps[2], color: hot, transparent: true, depthWrite: false, toneMapped: false, fog: false,
    blending: T.AdditiveBlending,
  }));
  flash.layers.set(NOINK);
  flash.position.set(0, 1.24, 0.22);
  parent.add(flash);

  const chance = rng(835);
  const ashColors = ["#77616a", "#9f837a", "#584d62", "#ae9287"].map(c => new T.Color(c));
  const vaporColors = ["#d0e5e9", "#b6c9d2", "#e2d7c9"].map(c => new T.Color(c));
  const puffs = Array.from({length: 46}, (_, i) => {
    const steam = i < 15;
    const palette = steam ? vaporColors : ashColors;
    const color = palette[i % palette.length];
    const sprite = new T.Sprite(new T.SpriteMaterial({
      color, map: maps[i % maps.length], transparent: true, depthWrite: false, toneMapped: false, fog: false,
    }));
    sprite.layers.set(NOINK);
    parent.add(sprite);
    return {
      sprite, color, steam, angle: chance() * 2 * Math.PI, bend: 0.3 + chance() * 0.9,
      tier: steam ? chance() : (i - 15) / 31,
      delay: steam ? 2 + chance() * 18 : 4 + (i - 15) * 0.72 + chance() * 9,
      stretch: 0.84 + chance() * 0.28, size: 0.68 + chance() * 0.74,
      spin: (chance() - 0.5) * 1.2,
    };
  });
  const spray = Array.from({length: 27}, (_, i) => {
    const fleck = mesh(parent, new T.SphereGeometry(0.045, 5, 4), new T.MeshBasicMaterial({
      color: i % 4 ? "#def2e8" : "#ffbf7f", transparent: true, depthWrite: false,
    }));
    fleck.layers.set(NOINK);
    return {fleck, angle: i / 27 * Math.PI * 2, speed: 1.6 + chance() * 3.5, lift: 0.7 + chance() * 2.8};
  });
  const wavefronts = [0, 5, 11].map((offset, i) => {
    const wave = mesh(parent, new T.TorusGeometry(1, 0.012 - i * 0.002, 6, 96), new T.MeshBasicMaterial({
      color: i === 0 ? "#c6fffa" : "#add5d9", depthWrite: false, transparent: true, opacity: 0,
    }), 0, 0.013 + i * 0.002);
    wave.rotation.x = -Math.PI / 2;
    wave.layers.set(NOINK);
    return {wave, offset};
  });

  return (age: number, u: number, cue: number, camera: T.PerspectiveCamera) => {
    const elapsed = age - cue + 1;
    const ignition = ramp(elapsed, 0, 3) * (1 - ramp(elapsed, 5, 21));
    const afterglow = ramp(elapsed, 1, 8) * (1 - ramp(elapsed, 13, 43));
    blast.intensity = ignition * 50 + afterglow * 8;
    flash.visible = ignition > 0.002;
    flash.scale.set(0.72 + ignition * 1.58, 0.62 + ignition * 1.28, 1);
    flash.material.opacity = ignition * 0.87;
    flash.material.color.copy(hot).multiplyScalar(1 + ignition * 7.2);
    water.offset.set(age * 0.00032, age * -0.00075);

    for (const {sprite, color, steam, angle, bend, tier, delay, stretch, size, spin} of puffs) {
      const t = elapsed - delay;
      const grow = ramp(t, 0, steam ? 38 : 49);
      const drift = Math.max(t,0) / 30;
      const radial = (steam ? 1.65 : 0.41 + tier * 0.61) * bend * grow;
      const y = steam ? 0.20 + 1.08 * tier * grow : 1.05 + (0.78 + tier * 3.50) * grow;
      const spread = grow * size * (steam ? 1.53 : 1.29 + tier * 0.53);
      const ember = steam ? 0.3 : 1 - tier * 0.65;
      sprite.visible = grow > 0.003;
      sprite.position.set(Math.cos(angle) * radial + drift * (steam ? 0.26 : 0.34), y + drift * (steam ? 0.025 : 0.12),
        Math.sin(angle) * radial * 0.77);
      sprite.scale.set(spread * (steam ? 1.9 : 1.24), spread * stretch, 1);
      sprite.material.rotation = spin + drift * (spin * 0.13);
      sprite.material.opacity = ramp(t, 0, 12) * (steam ? 0.72 * (1 - 0.44 * ramp(t, 62, 149)) : 0.88);
      sprite.material.color.copy(color).lerp(warm, Math.min(0.86, ember * (afterglow * 0.72 + ignition)));
    }

    for (const {fleck, angle, speed, lift} of spray) {
      const t = (elapsed - 2) / 30;
      const y = 0.76 + lift * t - 4.8 * t * t;
      fleck.visible = t >= 0 && t < 0.78 && y > 0.015;
      fleck.position.set(Math.cos(angle) * (0.35 + speed * t), Math.max(0.015, y),
        Math.sin(angle) * (0.35 + speed * t) * 0.92);
      fleck.material.opacity = 0.8 * (1 - ramp(t, 0.35, 0.74));
      fleck.scale.set(0.64, 1.12, 0.65);
    }

    for (const {wave, offset} of wavefronts) {
      const t = elapsed - offset;
      const expansion = ramp(t, 1, 101);
      wave.visible = t > 1 && t < 105;
      wave.scale.setScalar(1.6 + 10 * expansion);
      wave.material.opacity = ramp(t, 1, 10) * (1 - ramp(t, 28, 105)) * 0.64;
    }

    const kick = elapsed >= 2 && elapsed < 9 ? Math.cos(elapsed * Math.PI) * (9 - elapsed) / 7 : 0;
    const widen = ramp(elapsed, 7, 84);
    const cameraTarget = [0.20 + u * 0.72, 1.45 + 1.58 * widen, 0];
    aim(camera, [4.1 + u * 1.8 + kick * 0.032, 3.15 + 1.6 * widen, 9.4 + widen * 4.2], cameraTarget,
      -0.019 * (1 - widen) + kick * 0.005);
    // Keep the sky centered on the camera so its geometry stays inside the far plane.
    sky.position.copy(camera.position);
    return {focus: camera.position.distanceTo(new T.Vector3(...cameraTarget)), blur: 3.5};
  };
}

