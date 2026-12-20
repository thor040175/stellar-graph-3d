// Web Worker: runs the force layout off the main thread and sends the positions back.
// Two position buffers travel back and forth (transferred, not copied): the worker only
// sends when it holds one, so a slow main thread never piles up messages.
// Timers go through the worker scope: a worker has no window, and bare setTimeout trips the store's popout check.
import { createLayout, type Layout, type LayoutMsg } from "./layout";

interface WorkerScope {
  onmessage: ((e: MessageEvent<LayoutMsg>) => void) | null;
  postMessage(msg: unknown, transfer: Transferable[]): void;
  setTimeout(fn: () => void, ms: number): number;
  clearTimeout(id: number): void;
}
const scope = self as unknown as WorkerScope;

let layout: Layout | null = null;
const spare: Float32Array[] = [];
let timer: number | null = null;
let dirty = false;
// One tick per frame like the old in-thread layout, so the stars settle at the same pace
const FRAME_MS = 16;

const send = () => {
  if (!layout || !dirty) return;
  const buf = spare.pop();
  if (!buf) return;
  layout.write(buf);
  dirty = false;
  scope.postMessage({ type: "pos", buf }, [buf.buffer]);
};

const loop = () => {
  timer = null;
  if (!layout) return;
  const t0 = performance.now();
  if (layout.running()) { layout.tick(); dirty = true; }
  send();
  if (layout.running() || dirty) timer = scope.setTimeout(loop, Math.max(0, FRAME_MS - (performance.now() - t0)));
};
const wake = () => { if (timer === null) timer = scope.setTimeout(loop, 0); };

scope.onmessage = (e) => {
  const m = e.data;
  if (m.type === "init") {
    layout = createLayout(m.init);
    const n = m.init.pos.length;
    spare.length = 0;
    spare.push(new Float32Array(n), new Float32Array(n));
    dirty = true;
    wake();
  } else if (m.type === "buffer") {
    spare.push(m.buf);
    if (dirty) wake();
  } else if (m.type === "flags") {
    layout?.setFlags(m.flags);
  } else if (m.type === "reheat") {
    layout?.reheat(m.alpha); wake();
  } else if (m.type === "stop") {
    layout = null;
    if (timer !== null) scope.clearTimeout(timer);
    timer = null;
  }
};
