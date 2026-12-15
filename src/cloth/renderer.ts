import { HOOP } from './project';
import { STRIDE } from './stitch';
import type { Sett } from './plaid';

/** Where the camera is: the map point at the centre of the canvas and the zoom in CSS pixels per map unit. */
export interface View {
  x: number;
  y: number;
  ppu: number;
}
export interface Patch {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Corner radius; half the size makes a round badge. */
  r?: number;
  cloth: WebGLTexture;
}
export interface Thread {
  vao: WebGLVertexArrayObject;
  total: number;
}

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes, uCam, uLight;
uniform float uPpu;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
// Plain weave with a thread about 3-6 pixels wide at any zoom: two octaves, cross-faded. Returns shade and which thread is on top.
vec2 weave1(vec2 p, float period) {
  vec2 q = p / period;
  vec2 c = floor(q);
  vec2 f = fract(q) - 0.5;
  float over = mod(c.x + c.y, 2.0);
  float across = over > 0.5 ? f.x : f.y;
  float down = over > 0.5 ? f.y : f.x;
  float h = sqrt(max(0.0, 1.0 - across * across * 3.6)) * (1.0 - down * down * 1.5);
  float slub = over > 0.5 ? hash(c.x) : hash(c.y + 57.0);
  return vec2((0.62 + 0.46 * h) * (0.94 + 0.12 * slub), over);
}
vec2 weave(vec2 p) {
  float o = log2(5.0 / uPpu);
  vec2 a = weave1(p, exp2(floor(o))), b = weave1(p, exp2(floor(o) + 1.0));
  return vec2(mix(a.x, b.x, fract(o)), fract(o) < 0.5 ? a.y : b.y);
}
`;

const GROUND_VS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0), 0.0, 1.0); }`;

const GROUND_FS = `${COMMON}
uniform vec3 uTable, uSea;
out vec4 o;
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
void main() {
  vec2 p = uCam + (vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uRes * 0.5) / uPpu;
  float px = 1.0 / uPpu;
  float d = length(p);
  vec2 w = weave(p);
  // Table cloth: a broad, quiet two-tone stripe in the weave.
  vec3 table = uTable * mix(1.0, w.x, 0.45) * (0.975 + 0.035 * step(0.5, fract((w.y > 0.5 ? p.x : p.y) / 120.0)));
  float sh = length(p + uLight * 46.0) - ${HOOP}.0 - 44.0;
  table *= mix(0.5, 1.0, smoothstep(-50.0, 70.0, sh));
  vec3 sea = uSea * w.x * (1.0 - 0.28 * smoothstep(${HOOP}.0 - 70.0, ${HOOP}.0, d));
  vec3 col = mix(sea, table, smoothstep(-px, px, d - ${HOOP}.0));
  // Lacquered hoop with its brass screw.
  float t = (d - ${HOOP}.0 - 22.0) / 24.0;
  float ring = 1.0 - smoothstep(1.0 - px / 12.0, 1.0 + px / 12.0, abs(t));
  if (ring > 0.0) {
    vec3 N = normalize(vec3(p / d * t * 0.95, sqrt(max(0.05, 1.0 - t * t * 0.9))));
    vec3 H = normalize(normalize(vec3(uLight, 0.9)) + vec3(0, 0, 1));
    float split = smoothstep(0.0, 0.16, abs(t + 0.05));
    vec3 lac = vec3(0.79, 0.2, 0.16) * (0.35 + 0.75 * max(dot(N, normalize(vec3(uLight, 0.9))), 0.0)) * mix(0.45, 1.0, split);
    col = mix(col, lac + 0.5 * pow(max(dot(N, H), 0.0), 60.0), ring);
  }
  vec2 s = p - vec2(0.0, -${HOOP}.0 - 62.0);
  float screw = min(box(s, vec2(46.0, 15.0)) - 4.0, box(s - vec2(62.0, 0.0), vec2(9.0, 24.0)) - 3.0);
  vec3 brass = vec3(0.86, 0.62, 0.2) * (0.75 + 0.4 * cos(s.y / 17.0 - 0.6)) * (s.x > 48.0 ? 0.75 + 0.35 * step(0.5, fract(s.y / 7.0)) : 1.0);
  col = mix(col, brass, 1.0 - smoothstep(-px, px, screw));
  o = vec4(col, 1.0);
}`;

const PATCH_VS = `${COMMON}
uniform vec4 uBox;
out vec2 vP;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vP = c * (uBox.zw * 0.5 + 5.0);
  vec2 s = (uBox.xy + vP - uCam) * uPpu / uRes * 2.0;
  gl_Position = vec4(s.x, -s.y, 0.0, 1.0);
}`;

const PATCH_FS = `${COMMON}
uniform vec4 uBox;
uniform float uR, uBare;
uniform sampler2D uSett;
in vec2 vP;
out vec4 o;
float edge(vec2 p) {
  vec2 q = abs(p) - uBox.zw * 0.5 + uR;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uR;
  // Pinked edge: zigzag shears keep cloth from fraying.
  float run = uR * 2.0 >= min(uBox.z, uBox.w) ? atan(p.y, p.x) * uR : (q.x > q.y ? p.y : p.x);
  return d + abs(fract(run / 1.5) - 0.5) * 1.1;
}
void main() {
  float px = 1.0 / uPpu;
  float d = edge(vP);
  float body = 1.0 - smoothstep(-px, px, d);
  float shade = (1.0 - smoothstep(-0.6, 2.8, edge(vP + uLight * 1.1))) * 0.5 * uBare;
  vec2 w = weave(vP);
  vec2 at = vP / 24.0;
  vec3 yarn = texture(uSett, vec2(w.y > 0.5 ? at.x : at.y, w.y > 0.5 ? 0.25 : 0.75)).rgb;
  vec3 col = yarn * w.x * 1.04;
  float a = body + shade * (1.0 - body);
  o = vec4(col * body, a);
}`;

const THREAD_VS = `${COMMON}
layout(location = 0) in vec4 aSeg;
layout(location = 1) in float aHalf;
layout(location = 2) in vec4 aColour;
uniform float uCount, uGrow;
out vec2 vL;
out float vLen, vSeed;
flat out float vW;
flat out vec2 vU;
flat out vec3 vC;
void main() {
  // The newest stitches are still being pulled through.
  float g = uGrow > 0.0 ? clamp((uCount - float(gl_InstanceID)) / uGrow, 0.0, 1.0) : 1.0;
  vec2 a = aSeg.xy, b = mix(a, aSeg.zw, g);
  vec2 d = (b - a) * uPpu;
  float len = length(d);
  vec2 u = len > 0.001 ? d / len : vec2(1.0, 0.0);
  float w = max(aHalf * uPpu, 0.62);
  float pad = w * 1.7 + 1.0;
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vL = vec2(mix(-pad, len + pad, c.x), (c.y * 2.0 - 1.0) * pad);
  vec2 s = (a - uCam) * uPpu + u * vL.x + vec2(-u.y, u.x) * vL.y;
  gl_Position = vec4(s.x / uRes.x * 2.0, -s.y / uRes.y * 2.0, 0.0, 1.0);
  vLen = len; vW = w; vU = u; vC = aColour.rgb; vSeed = aColour.a;
}`;

const THREAD_FS = `${COMMON}
in vec2 vL;
in float vLen, vSeed;
flat in float vW;
flat in vec2 vU;
flat in vec3 vC;
out vec4 o;
void main() {
  float inset = min(vW * 0.7, vLen * 0.5);
  float along = clamp(vL.x, inset, vLen - inset);
  vec2 q = vec2(vL.x - along, vL.y);
  float d = length(q);
  float cover = 1.0 - smoothstep(vW - 0.7, vW + 0.7, d);
  float near = smoothstep(0.9, 2.6, vW);
  // Soft contact shadow on whatever lies underneath, away from the light.
  vec2 n = vec2(-vU.y, vU.x);
  vec2 off = vec2(dot(uLight, vU), dot(uLight, n)) * vW * 0.5;
  float sd = length(vec2(vL.x + off.x - clamp(vL.x + off.x, inset, vLen - inset), vL.y + off.y));
  float shadow = (1.0 - smoothstep(vW * 0.55, vW * 1.6, sd)) * 0.5 * near;
  if (cover + shadow < 0.004) discard;

  vec2 r = q / vW;
  float r2 = min(dot(r, r), 0.96);
  vec3 N = vec3(vU * r.x + n * r.y, sqrt(1.0 - r2));
  // Two-ply twist once the thread is thick enough to see it.
  float ply = smoothstep(3.0, 7.0, vW);
  float ph = (vL.x + vL.y * 0.9) / (vW * 1.9) * 6.2832 + vSeed * 40.0;
  float groove = 1.0 - ply * 0.2 * (0.5 - 0.5 * cos(ph));
  // Closer still: the fine strands of the floss, and the ends darkening where they dive into the cloth.
  float floss = smoothstep(6.0, 14.0, vW);
  groove *= 1.0 - floss * 0.24 * (0.5 + 0.5 * sin(vL.y / vW * 13.0 + vL.x / vW * 1.7 + vSeed * 9.0 + 1.4 * sin(vL.x / vW * 0.6 + vSeed * 20.0)));
  groove *= mix(1.0, 0.45 + 0.55 * smoothstep(0.0, vW * 1.9, min(vL.x, vLen - vL.x)), ply);
  N = normalize(N + vec3(vU * cos(ph) * 0.22 * ply, 0.0));
  vec2 f = normalize(vU - n * 0.6 * ply);
  vec3 T = normalize(vec3(f, 0.0) - N * dot(vec3(f, 0.0), N));
  vec3 L = normalize(vec3(uLight, 0.8));
  vec3 H = normalize(L + vec3(0, 0, 1));
  vec3 base = pow(vC, vec3(2.2)) * (0.86 + 0.28 * vSeed);
  float th = dot(T, H);
  float sheen = sqrt(max(0.0, 1.0 - th * th));
  vec3 lit = base * (0.34 + 0.86 * max(dot(N, L), 0.0)) * groove
           + (mix(base, vec3(1.0), 0.45) * pow(sheen, 60.0) * 0.13 + base * pow(sheen, 10.0) * 0.34) * N.z * groove;
  // From far away only the lie of the thread shows, as a lighter or darker field.
  vec3 far = base * (0.8 + 0.34 * pow(abs(dot(vU, normalize(vec2(-uLight.y, uLight.x)))), 1.5));
  vec3 col = pow(clamp(mix(far, lit, near), 0.0, 1.0), vec3(1.0 / 2.2));
  o = vec4(col * cover, cover + shadow * (1.0 - cover));
}`;

const rgb = (c: number): [number, number, number] => [
  ((c >> 16) & 255) / 255,
  ((c >> 8) & 255) / 255,
  (c & 255) / 255,
];

export class ClothRenderer {
  private gl: WebGL2RenderingContext;
  private programs: Record<
    'ground' | 'patch' | 'thread',
    { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
  >;
  private view: View = { x: 0, y: 0, ppu: 1 };
  private dpr = 1;
  /** Direction the light comes from, roughly unit length, y down. */
  light: [number, number] = [-0.5, -0.65];

  /** Throws when WebGL2 is missing; callers fall back to the plain story. */
  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    const make = (vs: string, fs: string) => {
      const p = gl.createProgram()!;
      for (const [type, src] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ] as const) {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
          throw new Error(gl.getShaderInfoLog(sh) ?? 'shader failed');
        gl.attachShader(p, sh);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(p) ?? 'link failed');
      const u: Record<string, WebGLUniformLocation | null> = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const { name } = gl.getActiveUniform(p, i)!;
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    this.programs = {
      ground: make(GROUND_VS, GROUND_FS),
      patch: make(PATCH_VS, PATCH_FS),
      thread: make(THREAD_VS, THREAD_FS),
    };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  upload(data: Float32Array): Thread {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const bytes = STRIDE * 4;
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, bytes, 0);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, bytes, 16);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, bytes, 20);
    for (const i of [0, 1, 2]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    return { vao, total: data.length / STRIDE };
  }

  /** A woven cloth from its warp and weft colours. */
  weave({ warp, weft }: Sett): WebGLTexture {
    const gl = this.gl;
    const n = 64;
    const px = new Uint8Array(n * 2 * 4);
    [warp, weft].forEach((yarns, row) => {
      for (let i = 0; i < n; i++) {
        const c = yarns[Math.floor((i / n) * yarns.length)];
        px.set([(c >> 16) & 255, (c >> 8) & 255, c & 255, 255], (row * n + i) * 4);
      }
    });
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /** Start a frame. Sizes are CSS pixels. */
  begin(view: View, width: number, height: number, dpr: number) {
    const gl = this.gl;
    const [w, h] = [Math.round(width * dpr), Math.round(height * dpr)];
    if (this.canvas.width !== w || this.canvas.height !== h)
      Object.assign(this.canvas, { width: w, height: h });
    this.view = view;
    this.dpr = dpr;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  private use(name: 'ground' | 'patch' | 'thread') {
    const { p, u } = this.programs[name];
    const gl = this.gl;
    gl.useProgram(p);
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform2f(u.uCam, this.view.x, this.view.y);
    gl.uniform1f(u.uPpu, this.view.ppu * this.dpr);
    gl.uniform2f(u.uLight, ...this.light);
    return u;
  }

  ground(table: number, sea: number) {
    const u = this.use('ground');
    this.gl.uniform3f(u.uTable, ...rgb(table));
    this.gl.uniform3f(u.uSea, ...rgb(sea));
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  patch({ x, y, w, h, r = 1, cloth }: Patch, shadow = 1) {
    if (!this.sees(x, y, w, h)) return;
    const gl = this.gl;
    const u = this.use('patch');
    gl.uniform4f(u.uBox, x, y, w, h);
    gl.uniform1f(u.uR, r);
    gl.uniform1f(u.uBare, shadow);
    gl.bindTexture(gl.TEXTURE_2D, cloth);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Draw the first `progress` (0 to 1) of a piece of sewing. */
  thread(t: Thread, progress = 1, grow = 60) {
    const gl = this.gl;
    const count = Math.ceil(t.total * Math.min(Math.max(progress, 0), 1));
    if (!count) return;
    const u = this.use('thread');
    gl.uniform1f(u.uCount, t.total * progress);
    gl.uniform1f(u.uGrow, progress < 1 ? grow : 0);
    gl.bindVertexArray(t.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    gl.bindVertexArray(null);
  }

  /** Is this box (centre and size in map units) on screen? */
  sees(x: number, y: number, w: number, h: number) {
    const s = this.view.ppu * this.dpr * 2;
    return (
      Math.abs(x - this.view.x) < w / 2 + 6 + this.canvas.width / s &&
      Math.abs(y - this.view.y) < h / 2 + 6 + this.canvas.height / s
    );
  }

  destroy() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
