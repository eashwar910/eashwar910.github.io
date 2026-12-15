import { useEffect, useRef } from 'react';
import { BADGE, badges, rim } from '../cloth/badges';
import { ClothRenderer, type Patch, type Thread } from '../cloth/renderer';
import { hem, PATCH_H, PATCH_W, scenes } from '../cloth/scenes';
import { Sampler } from '../cloth/stitch';
import type { Section } from '../content/landmarks';

/** A landmark patch by section, or a story patch by its chapter id. */
export type Piece = { badge: Section } | { scene: string };

type Made = { patch: Patch; thread: Thread };
let shared: ClothRenderer | null | undefined;
const made = new Map<string, Made>();

/** One off-screen renderer sews every still picture, so the page never runs out of WebGL contexts. */
function workshop() {
  if (shared === undefined)
    try {
      shared = new ClothRenderer(document.createElement('canvas'));
    } catch {
      shared = null; // no WebGL2: the pictures stay blank, the words next to them do not
    }
  return shared;
}

function make(cloth: ClothRenderer, piece: Piece): Made {
  const key = JSON.stringify(piece);
  const found = made.get(key);
  if (found) return found;
  const s = new Sampler(0.42, 4);
  let patch: Patch;
  if ('badge' in piece) {
    const b = badges[piece.badge];
    b.sew(s);
    rim(s, b.rim);
    patch = { x: 0, y: 0, w: BADGE * 2, h: BADGE * 2, r: BADGE, cloth: cloth.weave(b.cloth) };
  } else {
    const scene = scenes.find((c) => c.id === piece.scene)!;
    hem(s, PATCH_W, PATCH_H, scene.hem);
    scene.sew(s);
    patch = { x: 0, y: 0, w: PATCH_W, h: PATCH_H, cloth: cloth.weave(scene.cloth) };
  }
  const out = { patch, thread: cloth.upload(s.pack()) };
  made.set(key, out);
  return out;
}

/** An embroidered picture. The light on the thread follows the pointer while it is over the canvas. */
export default function Stitched({ piece, className = '' }: { piece: Piece; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(piece);
  useEffect(() => {
    const el = ref.current!;
    const cloth = workshop();
    if (!cloth) return;
    const item = make(cloth, JSON.parse(key) as Piece);
    const draw = (light: [number, number] = [-0.5, -0.65]) => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio, 2);
      cloth.light = light;
      cloth.begin({ x: 0, y: 0, ppu: Math.min(w / (item.patch.w + 5), h / (item.patch.h + 5)) }, w, h, dpr);
      cloth.patch(item.patch);
      cloth.thread(item.thread);
      el.width = cloth.canvas.width;
      el.height = cloth.canvas.height;
      el.getContext('2d')!.drawImage(cloth.canvas, 0, 0);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      draw([((e.clientX - r.left) / r.width - 0.5) * 1.5, ((e.clientY - r.top) / r.height - 0.5) * 1.5]);
    };
    const leave = () => draw();
    const watch = new ResizeObserver(() => draw());
    watch.observe(el);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      watch.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [key]);
  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
