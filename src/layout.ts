// Force layout of the graph. Runs inside a Web Worker (layout.worker.ts) so the
// main thread stays free; layoutClient.ts falls back to running it in place when
// no worker can be started. Only plain data goes in, so both sides share this code.
import { forceSimulation, forceLink, forceManyBody, forceCenter, type SimNode, type Force } from "d3-force-3d";

export interface LayoutFlags { expansion: boolean; folderGroup: boolean; subClusters: boolean; }

export interface LayoutAnchor { ids: number[]; dx: number; dy: number; dz: number; age: number; }

export interface LayoutInit {
  /** x, y, z per node */
  pos: Float32Array;
  /** source/target index pairs */
  links: Uint32Array;
  /** folder index per node (for the weaker cross-folder links in group mode) */
  folder: Int32Array;
  orphan: Uint8Array;
  /** target radius per node for the expansion layout */
  ageR: Float32Array;
  clusters: number[][];
  anchors: LayoutAnchor[];
  flags: LayoutFlags;
  alpha: number;
}

export type LayoutMsg =
  | { type: "init"; init: LayoutInit }
  | { type: "flags"; flags: LayoutFlags }
  | { type: "reheat"; alpha: number }
  | { type: "buffer"; buf: Float32Array }
  | { type: "stop" };

interface LNode extends SimNode { i: number; }
interface LLink { source: number | LNode; target: number | LNode; }

export interface Layout {
  tick(): void;
  running(): boolean;
  reheat(alpha: number): void;
  setFlags(f: LayoutFlags): void;
  write(out: Float32Array): void;
}

export function createLayout(init: LayoutInit): Layout {
  const N = init.orphan.length;
  const flags: LayoutFlags = { ...init.flags };
  const nodes: LNode[] = [];
  for (let i = 0; i < N; i++) nodes.push({ i, x: init.pos[i * 3], y: init.pos[i * 3 + 1], z: init.pos[i * 3 + 2] });
  const links: LLink[] = [];
  for (let k = 0; k < init.links.length; k += 2) links.push({ source: init.links[k], target: init.links[k + 1] });
  const isOrphan = (i: number) => init.orphan[i] === 1;
  const orphans = nodes.filter((n) => isOrphan(n.i));

  // With groups on, links between folders only hold loosely, otherwise hubs pull everything into the middle
  const linkForce = forceLink<LNode, LLink>(links).distance(34);
  const applyLinkStrength = () => (linkForce as unknown as { strength: (f: (l: LLink) => number) => void }).strength((l: LLink) => {
    const a = l.source, b = l.target;
    return flags.folderGroup && typeof a === "object" && typeof b === "object" && init.folder[a.i] !== init.folder[b.i] ? 0.02 : 0.4;
  });
  const sim = forceSimulation(nodes, 3)
    .force("link", linkForce)
    .force("charge", forceManyBody().strength(-140))
    .force("center", forceCenter(0, 0, 0))
    .alphaDecay(0.02)
    .stop();
  applyLinkStrength();
  sim.alpha(init.alpha);

  const push = (n: LNode, fx: number, fy: number, fz: number) => { n.vx = (n.vx ?? 0) + fx; n.vy = (n.vy ?? 0) + fy; n.vz = (n.vz ?? 0) + fz; };
  const custom = (fn: (alpha: number) => void): Force => { const f: Force = fn; f.initialize = () => {}; return f; };

  sim.force("orphan", custom((alpha) => {
    orphans.forEach((n, k) => {
      const x = n.x ?? 0, y = n.y ?? 0, z = n.z ?? 0;
      const r = Math.hypot(x, y, z) || 1;
      const f = (((190 + ((k * 37) % 90)) - r) / r) * 0.12 * alpha;
      push(n, x * f, y * f, z * f);
    });
  }));
  // Expansion: the oldest outside, the freshest in the core
  sim.force("age", custom((alpha) => {
    if (!flags.expansion || flags.folderGroup) return; // with groups the folder anchors age instead of single stars
    nodes.forEach((n) => {
      if (isOrphan(n.i)) return;
      const x = n.x ?? 0, y = n.y ?? 0, z = n.z ?? 0;
      const r = Math.hypot(x, y, z) || 1;
      const f = ((init.ageR[n.i] - r) / r) * 0.8 * alpha;
      push(n, x * f, y * f, z * f);
    });
  }));
  // Subfolders as star clusters: notes in the same subfolder are pulled toward their centre
  sim.force("cluster", custom((alpha) => {
    if (!flags.subClusters) return;
    init.clusters.forEach((g) => {
      let cx = 0, cy = 0, cz = 0;
      g.forEach((i) => { cx += nodes[i].x ?? 0; cy += nodes[i].y ?? 0; cz += nodes[i].z ?? 0; });
      cx /= g.length; cy /= g.length; cz /= g.length;
      g.forEach((i) => { const n = nodes[i]; push(n, (cx - (n.x ?? 0)) * 0.25 * alpha, (cy - (n.y ?? 0)) * 0.25 * alpha, (cz - (n.z ?? 0)) * 0.25 * alpha); });
    });
  }));
  // Top folders as clouds: each folder has an anchor on a sphere, further out the older it is (with expansion)
  sim.force("folders", custom((alpha) => {
    if (!flags.folderGroup) return;
    init.anchors.forEach((a) => {
      const R = flags.expansion ? 0.9 * a.age : 100, tx = a.dx * R, ty = a.dy * R, tz = a.dz * R;
      a.ids.forEach((i) => { const n = nodes[i]; push(n, (tx - (n.x ?? 0)) * 0.6 * alpha, (ty - (n.y ?? 0)) * 0.6 * alpha, (tz - (n.z ?? 0)) * 0.6 * alpha); });
    });
  }));

  const ALPHA_MIN = 0.001;
  return {
    tick: () => { sim.tick(); },
    running: () => sim.alpha() >= ALPHA_MIN,
    reheat: (alpha) => { sim.alpha(alpha); },
    setFlags: (f) => {
      const groupChanged = f.folderGroup !== flags.folderGroup;
      Object.assign(flags, f);
      if (groupChanged) applyLinkStrength();
    },
    write: (out) => {
      for (let i = 0; i < N; i++) { const n = nodes[i]; out[i * 3] = n.x ?? 0; out[i * 3 + 1] = n.y ?? 0; out[i * 3 + 2] = n.z ?? 0; }
    },
  };
}
