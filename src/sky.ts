import * as THREE from "three";
import { SKY_STARS, SKY_LINES, SKY_NAMES } from "./skydata";

const RADIUS = 3500;
const DEG = Math.PI / 180;

// B-V colour index to an approximate star colour (blue-white to orange-red).
const COLOR_STOPS: [number, number, number, number][] = [
  [-0.3, 0.6, 0.7, 1.0], [0.0, 0.8, 0.87, 1.0], [0.6, 1.0, 0.96, 0.88],
  [1.0, 1.0, 0.82, 0.6], [1.6, 1.0, 0.6, 0.4], [2.0, 1.0, 0.5, 0.3],
];
function starColor(bv: number, out: THREE.Color) {
  const stops = COLOR_STOPS;
  if (bv <= stops[0][0]) return out.setRGB(stops[0][1], stops[0][2], stops[0][3]);
  for (let i = 1; i < stops.length; i++) {
    if (bv <= stops[i][0]) {
      const a = stops[i - 1], b = stops[i], t = (bv - a[0]) / (b[0] - a[0]);
      return out.setRGB(a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t);
    }
  }
  const l = stops[stops.length - 1];
  return out.setRGB(l[1], l[2], l[3]);
}

// Equatorial coordinates (degrees) to a point on the sky sphere. Right-handed, north is +y.
function skyPoint(raDeg: number, decDeg: number, r: number, out: THREE.Vector3) {
  const a = raDeg * DEG, d = decDeg * DEG;
  return out.set(r * Math.cos(d) * Math.cos(a), r * Math.sin(d), -r * Math.cos(d) * Math.sin(a));
}

// Galactic coordinates (degrees) to equatorial coordinates (degrees).
function galacticToEquatorial(l: number, b: number): [number, number] {
  const raG = 192.85948 * DEG, decG = 27.12825 * DEG, lNcp = 122.93192 * DEG;
  const lr = l * DEG, br = b * DEG;
  const sinDec = Math.sin(decG) * Math.sin(br) + Math.cos(decG) * Math.cos(br) * Math.cos(lNcp - lr);
  const dec = Math.asin(sinDec);
  const ra = raG + Math.atan2(Math.cos(br) * Math.sin(lNcp - lr), Math.cos(decG) * Math.sin(br) - Math.sin(decG) * Math.cos(br) * Math.cos(lNcp - lr));
  return [ra / DEG, dec / DEG];
}

const POINT_VERT = `
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uPx;
  varying vec3 vColor;
  void main() {
    vColor = aColor;
    gl_PointSize = aSize * uPx;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const POINT_FRAG = `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * a * a, 1.0);
  }
`;

// Dark dust: draws black with the colour's red channel as opacity.
const DUST_FRAG = `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(0.0, 0.0, 0.0, vColor.r * a * a);
  }
`;

function pointCloud(pos: Float32Array, col: Float32Array, size: Float32Array, uniforms: { uPx: { value: number } }, dust = false, order = 0) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: POINT_VERT, fragmentShader: dust ? DUST_FRAG : POINT_FRAG,
    transparent: true, depthWrite: false, blending: dust ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = order;
  return pts;
}

export interface Sky {
  group: THREE.Group;
  uniforms: { uPx: { value: number } };
  dispose(): void;
}

function labelSprite(text: string, ra: number, dec: number): THREE.Sprite {
  const c = createEl("canvas");
  c.width = 256; c.height = 48;
  const g = c.getContext("2d")!;
  g.font = "22px Georgia, serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "rgba(170,190,255,0.9)";
  g.fillText(text.toUpperCase().split("").join(" "), 128, 24);
  const mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  skyPoint(ra, dec, RADIUS * 0.97, sp.position);
  sp.scale.set(RADIUS * 0.095, RADIUS * 0.095 * 48 / 256, 1);
  sp.frustumCulled = false;
  sp.renderOrder = 3;
  return sp;
}

export function createSky(opts: { lines: boolean; lang: "de" | "en"; glowTex: THREE.Texture; pixelRatio: number }): Sky {
  const group = new THREE.Group();
  const uniforms = { uPx: { value: opts.pixelRatio } };
  const tmp = new THREE.Vector3();
  const c = new THREE.Color();

  // The band of our own galaxy: dense towards the galactic centre in Sagittarius.
  const bandN = 30000;
  const bp = new Float32Array(bandN * 3), bc = new Float32Array(bandN * 3), bs = new Float32Array(bandN);
  let made = 0;
  while (made < bandN) {
    const l = Math.random() * 360;
    const wrapped = Math.min(l, 360 - l);
    const density = 0.25 + 1.5 * Math.exp(-(wrapped * wrapped) / (2 * 55 * 55));
    if (Math.random() * 1.75 > density) continue;
    const wide = Math.random() < 0.3;
    const g = (Math.random() + Math.random() + Math.random() - 1.5) * 2;
    const b = g * (wide ? 6.5 : 2.6);
    // Star clouds and the dark rift of dust along the plane make the band uneven.
    const clouds = 0.65 + 0.35 * Math.sin(l * 0.23 + 1.3) * Math.sin(b * 0.31 + l * 0.07);
    if (Math.random() > clouds + 0.15) continue;
    if (!wide && Math.abs(b) < 0.8 && l > 5 && l < 70 && Math.random() < 0.7) continue;
    const [ra, dec] = galacticToEquatorial(l, b);
    skyPoint(ra, dec, RADIUS, tmp);
    bp[made * 3] = tmp.x; bp[made * 3 + 1] = tmp.y; bp[made * 3 + 2] = tmp.z;
    const warm = Math.exp(-(wrapped * wrapped) / (2 * 30 * 30));
    const k = (wide ? 0.007 : 0.012) * (0.5 + density * 0.5);
    c.setRGB(0.72 + 0.28 * warm, 0.78 + 0.1 * warm, 1.0 - 0.3 * warm);
    bc[made * 3] = c.r * k; bc[made * 3 + 1] = c.g * k; bc[made * 3 + 2] = c.b * k;
    bs[made] = wide ? 11 : 6;
    made++;
  }
  group.add(pointCloud(bp, bc, bs, uniforms, false, 0));

  // Warm, dense bulge around the galactic centre in Sagittarius.
  const coreN = 7000;
  const cp = new Float32Array(coreN * 3), cc = new Float32Array(coreN * 3), cs = new Float32Array(coreN);
  for (let i = 0; i < coreN; i++) {
    const gauss = () => Math.random() + Math.random() + Math.random() - 1.5;
    const l = gauss() * 2 * 11, b = gauss() * 2 * 4.5;
    const [ra, dec] = galacticToEquatorial(l, b);
    skyPoint(ra, dec, RADIUS, tmp);
    cp[i * 3] = tmp.x; cp[i * 3 + 1] = tmp.y; cp[i * 3 + 2] = tmp.z;
    const k = 0.012 * Math.exp(-(l * l) / (2 * 14 * 14));
    c.setRGB(1.0, 0.82, 0.55);
    cc[i * 3] = c.r * k; cc[i * 3 + 1] = c.g * k; cc[i * 3 + 2] = c.b * k;
    cs[i] = 9;
  }
  group.add(pointCloud(cp, cc, cs, uniforms, false, 0));

  // Dark dust clouds along the plane (the Great Rift) that split the band.
  const dustN = 2600;
  const dp = new Float32Array(dustN * 3), dc = new Float32Array(dustN * 3), ds = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) {
    // Mostly between Cygnus (l about 80) and Scorpius (l about 340), thinner elsewhere.
    let l = Math.random() < 0.8 ? (Math.random() * 100 - 20) : Math.random() * 360;
    if (l < 0) l += 360;
    const w = Math.min(l, 360 - l);
    const g = (Math.random() + Math.random() - 1) * 2;
    const b = g * 2.2 + Math.sin(l * 0.4) * 1.2;
    const [ra, dec] = galacticToEquatorial(l, b);
    skyPoint(ra, dec, RADIUS, tmp);
    dp[i * 3] = tmp.x; dp[i * 3 + 1] = tmp.y; dp[i * 3 + 2] = tmp.z;
    const strength = (0.05 + 0.07 * Math.exp(-(w * w) / (2 * 45 * 45))) * (0.5 + 0.5 * Math.abs(Math.sin(l * 0.13 + i)));
    dc[i * 3] = strength; dc[i * 3 + 1] = 0; dc[i * 3 + 2] = 0;
    ds[i] = 14 + Math.random() * 26;
  }
  group.add(pointCloud(dp, dc, ds, uniforms, true, 1));

  // Real stars from the bright star catalogue.
  const n = SKY_STARS.length / 4;
  const sp = new Float32Array(n * 3), sc = new Float32Array(n * 3), ss = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const ra = SKY_STARS[i * 4] / 10, dec = SKY_STARS[i * 4 + 1] / 10, mag = SKY_STARS[i * 4 + 2] / 10, bv = SKY_STARS[i * 4 + 3] / 100;
    skyPoint(ra, dec, RADIUS, tmp);
    sp[i * 3] = tmp.x; sp[i * 3 + 1] = tmp.y; sp[i * 3 + 2] = tmp.z;
    starColor(bv, c);
    const bright = Math.min(1.4, 0.3 + (5.2 - mag) * 0.14);
    sc[i * 3] = c.r * bright; sc[i * 3 + 1] = c.g * bright; sc[i * 3 + 2] = c.b * bright;
    ss[i] = 2.2 + (5.2 - mag) * 0.9;
  }
  group.add(pointCloud(sp, sc, ss, uniforms, false, 2));

  const spriteMats: THREE.SpriteMaterial[] = [];

  // Constellation lines and names.
  let lineGeo: THREE.BufferGeometry | null = null;
  if (opts.lines) {
    const seg: number[] = [];
    for (const poly of SKY_LINES) {
      for (let i = 0; i + 3 < poly.length; i += 2) {
        skyPoint(poly[i] / 10, poly[i + 1] / 10, RADIUS, tmp); seg.push(tmp.x, tmp.y, tmp.z);
        skyPoint(poly[i + 2] / 10, poly[i + 3] / 10, RADIUS, tmp); seg.push(tmp.x, tmp.y, tmp.z);
      }
    }
    lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
    const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0x6f86d0, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }));
    lines.frustumCulled = false;
    lines.renderOrder = 3;
    group.add(lines);
    for (const [ra, dec, de, en] of SKY_NAMES) {
      const sp = labelSprite(opts.lang === "de" ? de : en, ra / 10, dec / 10);
      group.add(sp);
      spriteMats.push(sp.material);
    }
  }

  // Neighbouring galaxies: Andromeda and the two Magellanic Clouds.
  const addGalaxy = (ra: number, dec: number, widthDeg: number, heightDeg: number, tiltDeg: number, color: number, opacity: number) => {
    const mat = new THREE.SpriteMaterial({ map: opts.glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, rotation: tiltDeg * DEG });
    spriteMats.push(mat);
    const s = new THREE.Sprite(mat);
    skyPoint(ra, dec, RADIUS * 0.98, s.position);
    s.scale.set(RADIUS * widthDeg * DEG, RADIUS * heightDeg * DEG, 1);
    s.frustumCulled = false;
    group.add(s);
  };
  addGalaxy(10.68, 41.27, 4.5, 1.6, 35, 0xe8e0ff, 0.5);
  addGalaxy(80.9, -69.75, 11, 7, 0, 0xcfe0ff, 0.38);
  addGalaxy(13.19, -72.8, 5, 3.2, 0, 0xcfe0ff, 0.34);

  return {
    group, uniforms,
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
      });
      group.children.forEach((o) => { const mat = (o as THREE.Mesh).material; if (mat && !Array.isArray(mat) && "dispose" in mat) mat.dispose(); });
      spriteMats.forEach((m) => { if (m.map !== opts.glowTex) m.map?.dispose(); m.dispose(); });
      lineGeo?.dispose();
    },
  };
}
