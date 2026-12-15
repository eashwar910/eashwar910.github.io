import { useEffect, useRef } from 'react';
import { BADGE, badges, rim } from '../cloth/badges';
import { sewMap } from '../cloth/map';
import { ClothRenderer, type Patch, type Thread } from '../cloth/renderer';
import { hem, PATCH_H, PATCH_W, scenes } from '../cloth/scenes';
import { Sampler } from '../cloth/stitch';
import { Y } from '../cloth/yarn';
import type { Section } from '../content/landmarks';

/** A landmark patch by section, a story patch by its chapter id, or the whole map in its hoop. */
export type Piece = { badge: Section } | { scene: string } | { map: true };

/** `patch` is null for the map, which brings its own cloth and hoop. */
type Made = { patch: Patch | null; w: number; h: number; thread: Thread };
let shared: ClothRenderer | null | undefined;
const made = new Map<string, Made>();

/** One off-screen renderer sews every still picture, so the page never runs out of WebGL contexts. */
function workshop() {
  if (shared === undefined)
    try {
      shared = new ClothRenderer(document.createElement('canvas'));
    } catch {
      shared = null;
    }
  return shared;
}

function make(cloth: ClothRenderer, piece: Piece): Made {
  const key = JSON.stringify(piece);
  const found = made.get(key);
  if (found) return found;
  let s = new Sampler(0.42, 4);
  let patch: Patch | null = null;
  if ('map' in piece) s = sewMap();
  else if ('badge' in piece) {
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
  const out = { patch, w: patch?.w ?? 2290, h: patch?.h ?? 2290, thread: cloth.upload(s.pack()) };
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
    if (!cloth) {
      el.hidden = true; // no WebGL2: the words next to the picture still say everything
      return;
    }
    let item: Made | undefined;
    const draw = (light: [number, number] = [-0.5, -0.65]) => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!item || !w || !h) return;
      const dpr = Math.min(devicePixelRatio, 2);
      cloth.light = light;
      cloth.begin({ x: 0, y: 0, ppu: Math.min(w / (item.w + 5), h / (item.h + 5)) }, w, h, dpr);
      if (item.patch) cloth.patch(item.patch);
      else cloth.ground(Y.turmeric, Y.indigo);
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
    // Sewn when it comes within a screen of view, so opening the page stays quick.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        item = make(cloth, JSON.parse(key) as Piece);
        draw();
      },
      { rootMargin: '100% 0px' },
    );
    near.observe(el);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      near.disconnect();
      watch.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [key]);
  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
