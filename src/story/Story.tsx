import { useEffect, useRef, useState } from 'react';
import { lettersReady, sewWord } from '../cloth/lettering';
import { sewMap } from '../cloth/map';
import { ClothRenderer, type Thread } from '../cloth/renderer';
import { project } from '../cloth/project';
import { hem, PATCH_H, PATCH_W, scenes } from '../cloth/scenes';
import { Sampler } from '../cloth/stitch';
import { Y } from '../cloth/yarn';
import { campusPin, chapters, odishaPins } from '../content/story';
import { profile } from '../content/profile';
import { cameraAt, isPortrait, leg, needleAt, orbitView, PACE, route, sewnAt, TAIL, viewOf } from './camera';
import Label from './Label';

const LAST = chapters.length - 1;
const SMOOTHING = 8; // stiffness (rad/s) of the spring between scroll and camera
const INTRO_MS = 2600;

/** Names sewn onto the patches: [chapter, text, x, y on the patch]. Decoration only, no data is implied. */
const TAGS: [number, string, number, number][] = [
  [4, campusPin.name, 2, 19],
  [9, odishaPins[0].name, -15, 5],
  [9, odishaPins[1].name, 14, -6],
];

/** The embroidered map and the scroll-driven flight over it. Scroll position is the only clock. */
export default function Story({ onFail }: { onFail: () => void }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const tags = useRef<(HTMLSpanElement | null)[]>([]);
  const needle = useRef<SVGSVGElement>(null);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const start = () => {
      let cloth: ClothRenderer;
      try {
        cloth = new ClothRenderer(canvas.current!);
      } catch (e) {
        console.error('The embroidered story needs WebGL2, showing the still version.', e);
        onFail();
        return;
      }
      const box = stage.current!;
      let w = box.clientWidth;
      let h = box.clientHeight;
      let raf = 0;
      let last = 0;
      let now = 0; // story position, smoothed
      let speed = 0;
      let target = 0;
      let intro = 0; // 0 to 1: the map being sewn when the page opens
      let dirty = true;
      const aim = { x: -0.5, y: -0.65 };
      const finger = { x: -0.5, y: -0.65 };

      const patches = scenes.map((scene, i) => {
        const s = new Sampler(0.42, i + 1);
        const [x, y] = project(...scene.at);
        s.origin = [x, y];
        hem(s, PATCH_W, PATCH_H, scene.hem);
        scene.sew(s);
        return {
          x,
          y,
          w: PATCH_W,
          h: PATCH_H,
          cloth: cloth.weave(scene.cloth),
          thread: cloth.upload(s.pack()),
        };
      });
      const threads = route.map((path) => {
        const s = new Sampler(1.5, 3);
        s.run(path, Y.coral, { len: 5, gap: 3 });
        return cloth.upload(s.pack());
      });
      const map = cloth.upload(sewMap().pack());
      let name: Thread | null = null;
      const sewName = () => {
        const v = orbitView(w, h);
        const tall = isPortrait(w, h);
        const s = new Sampler(2 / v.ppu, 5);
        const left = v.x + ((tall ? 0.06 : 0.075) * w - w / 2) / v.ppu;
        const size = (tall ? Math.min(0.6 * w, 0.28 * h) : 0.3 * w) / v.ppu;
        let y = v.y + ((tall ? 0.08 : 0.15) * h - h / 2) / v.ppu;
        for (const word of profile.name.split(' '))
          y += sewWord(s, word, left, y, (size * word.length) / 7, Y.madder) + 16 / v.ppu;
        name = cloth.upload(s.pack());
      };

      const measure = () => {
        const r = root.current!.getBoundingClientRect();
        target = Math.min(Math.max(-r.top / (h * PACE), 0), LAST);
      };

      const draw = () => {
        const v = cameraAt(now, w, h);
        const { from, t } = leg(now);
        cloth.light = [aim.x, aim.y];
        cloth.begin(v, w, h, Math.min(devicePixelRatio, 2));
        cloth.ground(Y.turmeric, Y.indigo);
        const eased = 1 - (1 - intro) ** 3;
        cloth.thread(map, eased, 900);
        threads.forEach((th, i) => cloth.thread(th, i < from ? 1 : i === from ? t : 0, 3));
        if (name && now < 1) cloth.thread(name, intro, 12);
        patches.forEach((p, i) => {
          if (!cloth.sees(p.x, p.y, p.w, p.h)) return;
          cloth.patch(p);
          cloth.thread(p.thread, sewnAt(i + 1, now));
        });

        // Captions and tags ride on the cloth: at rest they are life size, in flight they shrink away with it.
        // Only the two chapters at either end of the flight show theirs.
        const pin = (el: HTMLElement | null, i: number, x: number, y: number) => {
          if (!el) return;
          const k = v.ppu / viewOf(i, w, h).ppu;
          const on = (i === from || i === from + 1) && k > 0.16 && k < 4;
          // Faded, not hidden: screen readers still get the whole story in order.
          el.style.opacity = on ? '1' : '0';
          if (on)
            el.style.transform = `translate(${(x - v.x) * v.ppu + w / 2}px, ${(y - v.y) * v.ppu + h / 2}px) scale(${k.toFixed(4)})`;
        };
        chapters.forEach((_, i) => {
          const home = viewOf(i, w, h);
          const el = labels.current[i];
          pin(el, i, home.x - w / 2 / home.ppu, home.y - h / 2 / home.ppu);
          // One caption at a time: neighbouring patches can be close enough to see each other's.
          const near = Math.min(Math.max((0.5 - Math.abs(now - i)) / 0.12, 0), 1);
          if (el && near < 1) el.style.opacity = String(near);
        });
        TAGS.forEach(([i, , x, y], n) => {
          const p = patches[i - 1];
          const el = tags.current[n];
          pin(el, i, p.x + x, p.y + y);
          if (el && sewnAt(i, now) < 0.9) el.style.opacity = '0';
        });
        const el = needle.current!;
        const flying = t > 0.002 && t < 0.998;
        el.style.opacity = flying ? '1' : '0';
        if (flying) {
          const { p, angle } = needleAt(from, t);
          el.style.transform = `translate(${(p[0] - v.x) * v.ppu + w / 2}px, ${(p[1] - v.y) * v.ppu + h / 2}px) rotate(${angle}rad)`;
        }
      };

      const tick = (time: number) => {
        const dt = Math.min((time - last) / 1000, 0.05);
        last = time;
        // Critically damped spring: wheel steps turn into one smooth pull, with no overshoot.
        const x = now - target;
        const k = (speed + SMOOTHING * x) * dt;
        const decay = Math.exp(-SMOOTHING * dt);
        speed = (speed - SMOOTHING * k) * decay;
        now = target + (x + k) * decay;
        const still = Math.abs(now - target) < 1e-4 && Math.abs(speed) < 1e-3;
        if (still) {
          now = target;
          speed = 0;
        }
        now = Math.min(Math.max(now, 0), LAST);
        if (intro < 1) intro = Math.min(1, intro + (dt * 1000) / INTRO_MS);
        aim.x += (finger.x - aim.x) * Math.min(dt * 7, 1);
        aim.y += (finger.y - aim.y) * Math.min(dt * 7, 1);
        const settled = still && intro === 1 && Math.hypot(aim.x - finger.x, aim.y - finger.y) < 0.004;
        draw();
        setChapter(Math.round(now));
        dirty = false;
        raf = settled ? 0 : requestAnimationFrame(tick);
      };
      const wake = () => {
        measure();
        // Nothing to draw once the portfolio covers the map.
        if (raf || root.current!.getBoundingClientRect().bottom < 0) return;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      };
      const resize = () => {
        w = box.clientWidth;
        h = box.clientHeight;
        sewName();
        wake();
      };
      const point = (e: PointerEvent) => {
        finger.x = -0.5 + (e.clientX / w - 0.5) * 0.9;
        finger.y = -0.65 + (e.clientY / h - 0.5) * 0.7;
        wake();
      };

      measure();
      now = target; // a reload part way starts where the scroll is
      if (target > 0.2) intro = 1;
      lettersReady().then(() => {
        sewName();
        wake();
      });
      if (dirty) wake();
      const watch = new ResizeObserver(resize);
      watch.observe(box);
      window.addEventListener('scroll', wake, { passive: true });
      window.addEventListener('pointermove', point, { passive: true });
      return () => {
        cancelAnimationFrame(raf);
        watch.disconnect();
        window.removeEventListener('scroll', wake);
        window.removeEventListener('pointermove', point);
      };
    };

    // Sewing the map takes a moment, so let the words paint first.
    let stop: (() => void) | undefined;
    let timer = 0;
    const paint = requestAnimationFrame(() => (timer = window.setTimeout(() => (stop = start()))));
    return () => {
      cancelAnimationFrame(paint);
      clearTimeout(timer);
      stop?.();
    };
  }, [onFail]);

  return (
    <section
      ref={root}
      id="story"
      aria-label="Story"
      className="relative bg-turmeric"
      style={{ height: `${(LAST + TAIL) * PACE * 100 + 100}vh` }}
    >
      {chapters.map((c, i) => (
        <span key={c.id} id={c.id} className="absolute" style={{ top: `${i * PACE * 100}vh` }} />
      ))}
      <div ref={stage} className="sticky top-0 h-screen overflow-hidden">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        {TAGS.map(([, text], n) => (
          <span
            key={text}
            ref={(el) => (tags.current[n] = el)}
            aria-hidden="true"
            className="pin-tag"
            style={{ opacity: 0 }}
          >
            <span>{text}</span>
          </span>
        ))}
        <svg
          ref={needle}
          aria-hidden="true"
          className="needle"
          style={{ opacity: 0 }}
          viewBox="-150 -8 160 16"
        >
          <path
            d="M4 0 C-40 -3.4 -110 -3.6 -138 -3.6 C-146 -3.6 -146 3.6 -138 3.6 C-110 3.6 -40 3.4 4 0 Z"
            fill="#dfe6ee"
          />
          <path d="M4 0 C-40 3.4 -110 3.6 -138 3.6 C-144 3.6 -145.4 1.8 -145.4 0 Z" fill="#8d9ab4" />
          <path
            d="M-138 -1.1 L-122 -1.1 M-138 1.1 L-122 1.1"
            stroke="#ee6c48"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
        {chapters.map((c, i) => (
          <div
            key={c.id}
            ref={(el) => (labels.current[i] = el)}
            className="pointer-events-none absolute left-0 top-0 h-full w-full origin-top-left"
            style={{ opacity: i ? 0 : 1 }}
          >
            <Label chapter={c} active={i === chapter} bare={i === 0} last={i === LAST} />
          </div>
        ))}
      </div>
    </section>
  );
}
