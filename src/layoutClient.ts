// Main-thread side of the layout: starts the worker and hands back the positions.
// If no worker can be started (or it fails), the same layout runs here, one tick per frame.
import workerCode from "virtual:layout-worker";
import { createLayout, type Layout, type LayoutFlags, type LayoutInit, type LayoutMsg } from "./layout";

export interface LayoutDriver {
  /** Call once per frame. Returns true when new positions were written. */
  frame(): boolean;
  reheat(alpha: number): void;
  setFlags(f: LayoutFlags): void;
  stop(): void;
  /** "worker" or "main", for the stats line */
  mode(): string;
}

export function startLayout(init: LayoutInit, onPositions: (pos: Float32Array) => void): LayoutDriver {
  const posCopy = init.pos.slice();
  let flags: LayoutFlags = { ...init.flags };
  let local: Layout | null = null;
  let worker: Worker | null = null;
  let url = "";
  let fresh: Float32Array | null = null;
  let localBuf: Float32Array | null = null;

  const fallback = () => {
    if (local) return;
    // Continue from the last positions the worker delivered
    local = createLayout({ ...init, pos: posCopy, flags });
    localBuf = new Float32Array(posCopy.length);
    killWorker();
  };
  const killWorker = () => {
    if (worker) { worker.terminate(); worker = null; }
    if (url) { URL.revokeObjectURL(url); url = ""; }
  };
  const post = (m: LayoutMsg, transfer: Transferable[] = []) => { worker?.postMessage(m, transfer); };

  try {
    url = URL.createObjectURL(new Blob([workerCode], { type: "text/javascript" }));
    worker = new Worker(url);
    worker.onmessage = (e: MessageEvent<{ type: string; buf: Float32Array }>) => {
      if (e.data.type !== "pos") return;
      // Keep the newest buffer; an older unread one goes straight back
      if (fresh) post({ type: "buffer", buf: fresh }, [fresh.buffer]);
      fresh = e.data.buf;
    };
    worker.onerror = (e) => { e.preventDefault(); fallback(); };
    post({ type: "init", init: { ...init, pos: init.pos.slice() } });
  } catch {
    fallback();
  }

  return {
    frame: () => {
      if (local && localBuf) {
        if (!local.running()) return false;
        local.tick(); local.write(localBuf); posCopy.set(localBuf);
        onPositions(localBuf);
        return true;
      }
      if (!fresh) return false;
      const buf = fresh; fresh = null;
      posCopy.set(buf);
      onPositions(buf);
      post({ type: "buffer", buf }, [buf.buffer]);
      return true;
    },
    reheat: (alpha) => { if (local) local.reheat(alpha); else post({ type: "reheat", alpha }); },
    setFlags: (f) => { flags = { ...f }; if (local) local.setFlags(flags); else post({ type: "flags", flags }); },
    stop: () => { post({ type: "stop" }); killWorker(); local = null; },
    mode: () => (local ? "main" : "worker"),
  };
}
