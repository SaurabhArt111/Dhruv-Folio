// @ts-nocheck
/* Glitch Carousel — Originkit (Framer property controls removed; rim palette retuned to the site palette). */
import { useEffect, useMemo, useRef } from "react"
import type { CSSProperties } from "react"

const REF_W = 1200
const REF_H = 700
const REF_ASPECT = REF_W / REF_H

type ImageSource = string | { src?: string; srcSet?: string; alt?: string } | null | undefined
interface CardItem { image?: ImageSource; offsetY?: number }
interface Band { spacing: number; curl: number; spread: number }
interface Look { glow: number; drift: number; aberration: number; grain: number }
interface Placement { x: number; y: number; angle: number; tilt: number }
interface Entrance { animate: boolean; delay: number; stagger: number }
interface Glitch { hover: boolean; reveal: boolean; columns: number; coverage: number }
type WheelMode = "off" | "horizontal" | "all"
interface Interaction { drag: boolean; wheel: WheelMode; sensitivity: number }
interface Autoplay { play: boolean; interval: number; direction: "left" | "right" }
interface Advanced {
    flatEnd: number; foldEnd: number; drop: number; rise: number; widen: number; lens: number
    blockDark: number; veilDark: number; frost: number; revealTime: number; hoverBuild: number; pixelRatio: number
}

export interface GlitchCarouselProps {
    images?: Array<CardItem | ImageSource>
    background?: string
    band?: Partial<Band>
    cardWidth?: number
    cardHeight?: number
    radius?: number
    look?: Partial<Look>
    placement?: Partial<Placement>
    entrance?: Partial<Entrance>
    glitch?: Partial<Glitch>
    interaction?: Partial<Interaction>
    autoplay?: Partial<Autoplay>
    glide?: number
    advanced?: Partial<Advanced>
    style?: CSSProperties
}

const DEFAULT_BACKGROUND = "#000000"
const DEFAULT_BAND: Band = { spacing: 3, curl: 5, spread: 5 }
const DEFAULT_CARD_WIDTH = 207
const DEFAULT_CARD_HEIGHT = 311
const DEFAULT_RADIUS = 14
const DEFAULT_LOOK: Look = { glow: 0, drift: 5, aberration: 4, grain: 0 }
const DEFAULT_PLACEMENT: Placement = { x: 0, y: 0, angle: 0, tilt: 0 }
const DEFAULT_ENTRANCE: Entrance = { animate: true, delay: 0.15, stagger: 0.12 }
const DEFAULT_GLITCH: Glitch = { hover: true, reveal: true, columns: 5.5, coverage: 28 }
const DEFAULT_INTERACTION: Interaction = { drag: true, wheel: "horizontal", sensitivity: 5 }
const DEFAULT_AUTOPLAY: Autoplay = { play: true, interval: 2.6, direction: "left" }
const DEFAULT_GLIDE = 5
const DEFAULT_ADVANCED: Advanced = {
    flatEnd: 0.66, foldEnd: 2.05, drop: 30.5, rise: 5.8, widen: 20, lens: 1500,
    blockDark: 18, veilDark: 42, frost: 80, revealTime: 0.65, hoverBuild: 0.6, pixelRatio: 2,
}

const GAP_PER_STEP = 2.8
const GLOW_REACH = 0.091
const DRIFT_PERIOD = 10
const CA_PER_STEP = 0.75
const GRAIN_PER_STEP = 0.006
const BLACK_SPAN = 0.15
const BLOCK_SPREAD = 0.7
const HOVER_CLEAR = 0.3
const DRAG_EASE = 0.035
const THROW_TIME = 0.2
const REVEAL_DELAY = 0.3
const RISE_TAIL = 0.02
const RIM_DIV = 8
const MAX_PIXELS = 4_200_000
const MIN_QUALITY = 0.6

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x)
const num = (v: unknown, d: number) => (typeof v === "number" && isFinite(v) ? v : d)
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d)

function imageOf(item: CardItem | ImageSource): string {
    if (!item) return ""
    if (typeof item === "string") return item
    if ("image" in item || "offsetY" in item) return imageOf((item as CardItem).image)
    const o = item as { src?: string }
    return typeof o.src === "string" ? o.src : ""
}
function offsetOf(item: CardItem | ImageSource): number {
    if (item && typeof item === "object" && "offsetY" in item) {
        const v = (item as CardItem).offsetY
        return typeof v === "number" && isFinite(v) ? v : 0
    }
    return 0
}
function parseColor(c: string | undefined, fallback: [number, number, number]): [number, number, number] {
    if (!c || typeof c !== "string") return fallback
    const s = c.trim()
    let m = /^#([0-9a-f]{3,8})$/i.exec(s)
    if (m) {
        let h = m[1]
        if (h.length === 3 || h.length === 4) h = h.split("").map((x) => x + x).join("")
        return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]
    }
    m = /^rgba?\(([^)]+)\)$/i.exec(s)
    if (m) {
        const p = m[1].split(/[\s,/]+/).filter(Boolean).map((x) => parseFloat(x))
        if (p.length >= 3 && p.every((x) => isFinite(x))) return [p[0] / 255, p[1] / 255, p[2] / 255]
    }
    return fallback
}
function smooth(a: number, b: number, x: number): number {
    const t = clamp((x - a) / Math.max(1e-6, b - a), 0, 1)
    return t * t * (3 - 2 * t)
}
function smoothInt(a: number, b: number, x: number): number {
    if (x <= a) return 0
    const w = Math.max(1e-6, b - a)
    if (x >= b) return w / 2 + (x - b)
    const t = (x - a) / w
    return w * (t * t * t - (t * t * t * t) / 2)
}

const PLACEHOLDERS: Array<{ stops: string[]; angle: number; glow: [number, number, number, string] }> = [
    { stops: ["#051521", "#4c7272", "#89b9b2", "#ced6d6"], angle: 100, glow: [0.62, 0.32, 0.5, "rgba(255,255,255,0.45)"] },
    { stops: ["#052630", "#4c7272", "#89b9b2"], angle: 60, glow: [0.35, 0.65, 0.45, "rgba(206,214,214,0.5)"] },
    { stops: ["#ced6d6", "#89b9b2", "#052630"], angle: 75, glow: [0.45, 0.35, 0.4, "rgba(255,255,255,0.6)"] },
]
function paintPlaceholder(doc: Document, i: number): HTMLCanvasElement {
    const c = doc.createElement("canvas")
    c.width = 400
    c.height = 600
    const g = c.getContext("2d")
    if (!g) return c
    const p = PLACEHOLDERS[i % PLACEHOLDERS.length]
    const a = (p.angle * Math.PI) / 180
    const cx = c.width / 2, cy = c.height / 2
    const len = Math.abs(c.width * Math.cos(a)) / 2 + Math.abs(c.height * Math.sin(a)) / 2
    const lin = g.createLinearGradient(cx - Math.cos(a) * len, cy - Math.sin(a) * len, cx + Math.cos(a) * len, cy + Math.sin(a) * len)
    p.stops.forEach((s, k) => lin.addColorStop(k / Math.max(1, p.stops.length - 1), s))
    g.fillStyle = lin
    g.fillRect(0, 0, c.width, c.height)
    const [gx, gy, gr, gc] = p.glow
    const R = gr * Math.max(c.width, c.height)
    const rad = g.createRadialGradient(gx * c.width, gy * c.height, 0, gx * c.width, gy * c.height, R)
    rad.addColorStop(0, gc)
    rad.addColorStop(1, gc.replace(/[\d.]+\)$/, "0)"))
    g.fillStyle = rad
    g.fillRect(0, 0, c.width, c.height)
    return c
}

type M3 = Float64Array
function m3(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number): M3 {
    const m = new Float64Array(9)
    m[0] = a; m[1] = b; m[2] = c; m[3] = d; m[4] = e; m[5] = f; m[6] = g; m[7] = h; m[8] = i
    return m
}
function mul3(A: M3, B: M3, out: M3): M3 {
    const a0 = A[0], a1 = A[1], a2 = A[2], a3 = A[3], a4 = A[4], a5 = A[5], a6 = A[6], a7 = A[7], a8 = A[8]
    const b0 = B[0], b1 = B[1], b2 = B[2], b3 = B[3], b4 = B[4], b5 = B[5], b6 = B[6], b7 = B[7], b8 = B[8]
    out[0] = a0 * b0 + a1 * b3 + a2 * b6
    out[1] = a0 * b1 + a1 * b4 + a2 * b7
    out[2] = a0 * b2 + a1 * b5 + a2 * b8
    out[3] = a3 * b0 + a4 * b3 + a5 * b6
    out[4] = a3 * b1 + a4 * b4 + a5 * b7
    out[5] = a3 * b2 + a4 * b5 + a5 * b8
    out[6] = a6 * b0 + a7 * b3 + a8 * b6
    out[7] = a6 * b1 + a7 * b4 + a8 * b7
    out[8] = a6 * b2 + a7 * b5 + a8 * b8
    return out
}
function inv3(m: M3, out: M3): boolean {
    const a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8]
    const A = e * i - f * h
    const B = -(d * i - f * g)
    const C = d * h - e * g
    const det = a * A + b * B + c * C
    if (Math.abs(det) < 1e-12) return false
    const k = 1 / det
    out[0] = A * k
    out[1] = -(b * i - c * h) * k
    out[2] = (b * f - c * e) * k
    out[3] = B * k
    out[4] = (a * i - c * g) * k
    out[5] = -(a * f - c * d) * k
    out[6] = C * k
    out[7] = -(a * h - b * g) * k
    out[8] = (a * e - b * d) * k
    return true
}
function squareToQuad(q: number[], out: M3): M3 {
    const x0 = q[0], y0 = q[1], x1 = q[2], y1 = q[3], x2 = q[4], y2 = q[5], x3 = q[6], y3 = q[7]
    const sx = x0 - x1 + x2 - x3
    const sy = y0 - y1 + y2 - y3
    if (Math.abs(sx) < 1e-9 && Math.abs(sy) < 1e-9) {
        out[0] = x1 - x0; out[1] = x3 - x0; out[2] = x0
        out[3] = y1 - y0; out[4] = y3 - y0; out[5] = y0
        out[6] = 0; out[7] = 0; out[8] = 1
        return out
    }
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2
    const den = dx1 * dy2 - dx2 * dy1
    const g = (sx * dy2 - dx2 * sy) / den
    const h = (dx1 * sy - sx * dy1) / den
    out[0] = x1 - x0 + g * x1; out[1] = x3 - x0 + h * x3; out[2] = x0
    out[3] = y1 - y0 + g * y1; out[4] = y3 - y0 + h * y3; out[5] = y0
    out[6] = g; out[7] = h; out[8] = 1
    return out
}

const COMMON = `
uniform vec2 uBuf;
uniform float uDev;
uniform vec2 uFrame;
uniform vec3 uBase;
uniform float uGrain;
uniform sampler2D uRim;

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}
float grain(vec2 sp) { return (hash12(floor(sp) + 17.0) - 0.5) * uGrain; }
vec2 cssPos() { return vec2(gl_FragCoord.x, uBuf.y - gl_FragCoord.y) / uDev; }
vec4 rim(vec2 sp) { return texture(uRim, vec2(sp.x / uFrame.x, 1.0 - sp.y / uFrame.y)); }
`

const RIM_FS = `#version 300 es
precision highp float;
uniform vec2 uGrid;
uniform vec2 uFrame;
uniform float uS;
uniform float uGlowW;
uniform float uGlowA;
uniform float uPhase;
out vec4 o;

const vec3 P0 = vec3(0.560, 0.765, 0.733);
const vec3 P1 = vec3(0.725, 0.847, 0.824);
const vec3 P2 = vec3(0.808, 0.839, 0.839);
const vec3 P3 = vec3(0.435, 0.639, 0.639);
const vec3 P4 = vec3(0.651, 0.812, 0.788);

vec3 pal(float t) {
    t = fract(t) * 5.0;
    float i = floor(t);
    float f = t - i;
    f = f * f * (3.0 - 2.0 * f);
    vec3 a = P0; vec3 b = P1;
    if (i < 0.5) { a = P0; b = P1; }
    else if (i < 1.5) { a = P1; b = P2; }
    else if (i < 2.5) { a = P2; b = P3; }
    else if (i < 3.5) { a = P3; b = P4; }
    else { a = P4; b = P0; }
    return mix(a, b, f);
}

void main() {
    vec2 sp = vec2(gl_FragCoord.x / uGrid.x, 1.0 - gl_FragCoord.y / uGrid.y) * uFrame;
    vec2 d = max(min(sp, uFrame - sp), 0.0) / max(uGlowW, 1e-3);
    float ax = exp(-d.x * sqrt(d.x));
    float ay = exp(-d.y * sqrt(d.y));
    float a = 1.0 - (1.0 - ax) * (1.0 - ay);
    vec2 q = (sp - uFrame * 0.5) / uS;
    float ang = atan(q.y, q.x) * 0.15915494;
    o = vec4(pal(ang - uPhase), a * uGlowA);
}
`

const BG_VS = `#version 300 es
in vec2 aP;
void main() { gl_Position = vec4(aP * 4.0 - 1.0, 0.0, 1.0); }
`

const BG_FS = `#version 300 es
precision highp float;
${COMMON}
out vec4 o;
void main() {
    vec2 sp = cssPos();
    vec4 r = rim(sp);
    vec3 c = mix(uBase, r.rgb, r.a) + grain(sp);
    o = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`

const CARD_VS = `#version 300 es
in vec2 aP;
uniform mat3 uM;
uniform vec2 uExt;
out vec2 vUV;
void main() {
    vec2 uv = mix(-uExt, 1.0 + uExt, aP);
    vec3 p = uM * vec3(uv, 1.0);
    vUV = uv;
    gl_Position = vec4(p.xy, 0.0, p.z);
}
`

const CARD_FS = `#version 300 es
precision highp float;
${COMMON}
in vec2 vUV;
uniform sampler2D uTex;
uniform vec2 uMat;
uniform float uRad;
uniform vec4 uCrop;
uniform float uCols;
uniform float uSeed;
uniform float uHSeed;
uniform float uHover;
uniform float uCover;
uniform float uReveal;
uniform float uAlpha;
uniform float uDark;
uniform float uVeil;
uniform float uLod;
uniform float uFrost;
uniform float uCA;
out vec4 o;

float sdRR(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float h3(vec2 c, float s, float k) {
    return hash12(c * vec2(1.731, 2.417) + vec2(s * 13.17 + k * 71.3, s * 5.73 - k * 29.1) + 3.1);
}
vec2 cropUV(vec2 m) { return uCrop.xy * clamp(m / uMat, 0.0, 1.0) + uCrop.zw; }

void main() {
    vec2 m = vUV * uMat;
    vec2 dmx = dFdx(m);
    vec2 dmy = dFdy(m);
    vec2 sp = cssPos();

    vec2 rel = (sp - uFrame * 0.5) / (uFrame * 0.5);
    float cx = uCA * uDev * rel.x * abs(rel.x);
    float cy = uCA * uDev * rel.y * abs(rel.y) * 0.35;
    vec2 dm = dmx * cx - dmy * cy;

    vec2 hb = uMat * 0.5;
    float dG = sdRR(m - hb, hb, uRad);
    float dR = sdRR(m + dm - hb, hb, uRad);
    float dB = sdRR(m - dm - hb, hb, uRad);
    float fw = max(length(vec2(dFdx(dG), dFdy(dG))), 1e-4);
    vec3 cov = clamp(0.5 - vec3(dR, dG, dB) / fw, 0.0, 1.0) * uAlpha;
    float A = max(cov.r, max(cov.g, cov.b));

    float tr = texture(uTex, cropUV(m + dm)).r;
    vec4 tg = texture(uTex, cropUV(m));
    float tb = texture(uTex, cropUV(m - dm)).b;
    vec3 veil = textureLod(uTex, cropUV(m), uLod).rgb * uVeil;
    vec3 img = vec3(tr, tg.g, tb);

    if (A <= 0.0) discard;

    float cell = uMat.x / max(uCols, 1.0);
    vec2 cid = floor(m / cell);
    float t0 = h3(cid, uSeed, 1.0) * ${BLOCK_SPREAD.toFixed(3)};
    float st = 2.0;
    if (uReveal < t0) st = 0.0;
    else if (uReveal < t0 + ${BLACK_SPAN.toFixed(3)}) st = 1.0;
    if (st > 1.5 && h3(cid, uHSeed, 2.0) < uCover && h3(cid, uHSeed, 3.0) < uHover) st = 1.0;

    vec3 col = img;
    if (st < 0.5) col = veil;
    else if (st < 1.5) col = img * uDark + vec3(0.010, 0.010, 0.018);

    vec4 r = rim(sp);
    float gn = grain(sp);
    vec3 bg = mix(uBase, r.rgb, r.a) + gn;
    col = mix(col, r.rgb, r.a * uFrost) + gn;
    o = vec4(clamp(bg * A + (col - bg) * cov, 0.0, 1.0), A);
}
`

interface Settings {
    images: Array<{ src: string; offsetY: number }>
    base: [number, number, number]
    background: string
    band: Band
    W: number
    H: number
    radius: number
    look: Look
    placement: Placement
    entrance: Entrance
    glitch: Glitch
    interaction: Interaction
    autoplay: Autoplay
    glide: number
    adv: Advanced
}

function mergeSettings(p: GlitchCarouselProps): Settings {
    const band = { ...DEFAULT_BAND, ...(p.band || {}) }
    const look = { ...DEFAULT_LOOK, ...(p.look || {}) }
    const placement = { ...DEFAULT_PLACEMENT, ...(p.placement || {}) }
    const entrance = { ...DEFAULT_ENTRANCE, ...(p.entrance || {}) }
    const glitch = { ...DEFAULT_GLITCH, ...(p.glitch || {}) }
    const interaction = { ...DEFAULT_INTERACTION, ...(p.interaction || {}) }
    const autoplay = { ...DEFAULT_AUTOPLAY, ...(p.autoplay || {}) }
    const adv = { ...DEFAULT_ADVANCED, ...(p.advanced || {}) }
    const list = Array.isArray(p.images) ? p.images : []
    const wheel: WheelMode = interaction.wheel === "off" || interaction.wheel === "all" || interaction.wheel === "horizontal" ? interaction.wheel : DEFAULT_INTERACTION.wheel
    const background = typeof p.background === "string" ? p.background : DEFAULT_BACKGROUND
    return {
        images: list.map((it) => ({ src: imageOf(it), offsetY: offsetOf(it) })).filter((x) => !!x.src),
        base: parseColor(background, [0, 0, 0]),
        background,
        band: { spacing: clamp(num(band.spacing, 3), 0, 20), curl: clamp(num(band.curl, 5), 0, 10), spread: clamp(num(band.spread, 5), 0, 10) },
        W: clamp(num(p.cardWidth, DEFAULT_CARD_WIDTH), 20, 2000),
        H: clamp(num(p.cardHeight, DEFAULT_CARD_HEIGHT), 20, 2000),
        radius: Math.max(0, num(p.radius, DEFAULT_RADIUS)),
        look: { glow: clamp(num(look.glow, 0), 0, 10), drift: clamp(num(look.drift, 5), 0, 10), aberration: clamp(num(look.aberration, 4), 0, 10), grain: clamp(num(look.grain, 0), 0, 10) },
        placement: { x: clamp(num(placement.x, 0), -50, 50), y: clamp(num(placement.y, 0), -50, 50), angle: clamp(num(placement.angle, 0), -180, 180), tilt: clamp(num(placement.tilt, 0), -60, 60) },
        entrance: { animate: bool(entrance.animate, true), delay: Math.max(0, num(entrance.delay, 0.15)), stagger: Math.max(0, num(entrance.stagger, 0.12)) },
        glitch: { hover: bool(glitch.hover, true), reveal: bool(glitch.reveal, true), columns: clamp(num(glitch.columns, 5.5), 1, 24), coverage: clamp(num(glitch.coverage, 28), 0, 100) },
        interaction: { drag: bool(interaction.drag, true), wheel, sensitivity: clamp(num(interaction.sensitivity, 5), 0, 10) },
        autoplay: { play: bool(autoplay.play, true), interval: clamp(num(autoplay.interval, 2.6), 0.5, 30), direction: autoplay.direction === "right" ? "right" : "left" },
        glide: clamp(num(p.glide, DEFAULT_GLIDE), 0, 10),
        adv: {
            flatEnd: clamp(num(adv.flatEnd, 0.66), 0, 6), foldEnd: clamp(num(adv.foldEnd, 2.05), 0.1, 8), drop: clamp(num(adv.drop, 30.5), 0, 90),
            rise: clamp(num(adv.rise, 5.8), 0, 40), widen: clamp(num(adv.widen, 20), 0, 100), lens: clamp(num(adv.lens, 1500), 300, 6000),
            blockDark: clamp(num(adv.blockDark, 18), 0, 100), veilDark: clamp(num(adv.veilDark, 42), 0, 100), frost: clamp(num(adv.frost, 80), 0, 100),
            revealTime: clamp(num(adv.revealTime, 0.65), 0.05, 5), hoverBuild: clamp(num(adv.hoverBuild, 0.6), 0.05, 5), pixelRatio: clamp(num(adv.pixelRatio, 2), 0.5, 3),
        },
    }
}

interface TexEntry { tex: WebGLTexture | null; w: number; h: number; source: TexImageSource | null; ready: boolean }
interface CardState { reveal: number; wait: number; hover: number; hoverOn: boolean; hSeed: number; seed: number }
interface CardDraw { i: number; s: number; Mclip: M3; Mcss: M3; absA: number; onScreen: boolean }
interface Engine { update(s: Settings): void; destroy(): void }

function createEngine(root: HTMLDivElement, canvas: HTMLCanvasElement, initial: Settings): Engine {
    let S = initial
    const doc = root.ownerDocument
    const win = doc.defaultView || window
    const reduced = win.matchMedia ? win.matchMedia("(prefers-reduced-motion: reduce)") : null
    const isReduced = () => !!(reduced && reduced.matches)

    let gl: WebGL2RenderingContext | null = null
    let bgProg: WebGLProgram | null = null
    let cardProg: WebGLProgram | null = null
    let rimProg: WebGLProgram | null = null
    let rimTex: WebGLTexture | null = null
    let rimFbo: WebGLFramebuffer | null = null
    let rimW = 0
    let rimH = 0
    let vao: WebGLVertexArrayObject | null = null
    let parallel: { COMPLETION_STATUS_KHR: number } | null = null
    let pendingLink = false
    let glReady = false
    let glFailed = false
    let lost = false
    let shownCanvas = false
    const UB: Record<string, WebGLUniformLocation | null> = {}
    const UC: Record<string, WebGLUniformLocation | null> = {}
    const UR: Record<string, WebGLUniformLocation | null> = {}
    const texBySrc = new Map<string, TexEntry>()
    let placeholderTex: TexEntry[] = []

    let cssW = 0
    let cssH = 0
    let shown = 1
    let quality = 1
    let bufW = 0
    let bufH = 0
    let pendingResize = true

    let pos = 0
    let target = 0
    let phase = 0
    let waitT = 0
    let entranceT = -1
    let entranceDone = !S.entrance.animate
    const cards = new Map<number, CardState>()
    let seedCounter = 1
    let laidOut = false
    const draws: CardDraw[] = []
    const pool: CardDraw[] = []

    let ptrClientX = 0
    let ptrClientY = 0
    let ptrInside = false
    let ptrDirty = false
    let ptrType = "mouse"
    let hovered: number | null = null
    let dragging = false
    let dragId = -1
    let downX = 0
    let downTarget = 0
    let dragScale = 1
    let dragMoved = false
    const samples: Array<{ t: number; p: number }> = []

    let raf = 0
    let timer = 0
    let visible = true
    let pageVisible = !doc.hidden
    let lastTick = 0
    let lastStep = 0
    let tickCount = 0
    const gaps: number[] = []
    let period = 1000 / 60
    let slowFrames = 0
    let quickFrames = 0
    let raiseLocked = false
    let busy = true
    let destroyed = false

    const T1 = new Float64Array(9)
    const Hq = new Float64Array(9)
    const Inv = new Float64Array(9)
    const Pre = new Float64Array(9)
    const ClipM = new Float64Array(9)
    const colBuf = new Float32Array(9)
    const quad = [0, 0, 0, 0, 0, 0, 0, 0]

    function initGL(): boolean {
        const ctx = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "low-power" })
        if (!ctx) return false
        gl = ctx
        parallel = ctx.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null
        const mk = (vsSrc: string, fsSrc: string): WebGLProgram | null => {
            const vs = ctx.createShader(ctx.VERTEX_SHADER)
            const fs = ctx.createShader(ctx.FRAGMENT_SHADER)
            const p = ctx.createProgram()
            if (!vs || !fs || !p) return null
            ctx.shaderSource(vs, vsSrc)
            ctx.shaderSource(fs, fsSrc)
            ctx.compileShader(vs)
            ctx.compileShader(fs)
            ctx.attachShader(p, vs)
            ctx.attachShader(p, fs)
            ctx.bindAttribLocation(p, 0, "aP")
            ctx.linkProgram(p)
            return p
        }
        bgProg = mk(BG_VS, BG_FS)
        cardProg = mk(CARD_VS, CARD_FS)
        rimProg = mk(BG_VS, RIM_FS)
        if (!bgProg || !cardProg || !rimProg) return false
        rimTex = ctx.createTexture()
        rimFbo = ctx.createFramebuffer()
        rimW = 0
        rimH = 0
        vao = ctx.createVertexArray()
        ctx.bindVertexArray(vao)
        const buf = ctx.createBuffer()
        ctx.bindBuffer(ctx.ARRAY_BUFFER, buf)
        ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), ctx.STATIC_DRAW)
        ctx.enableVertexAttribArray(0)
        ctx.vertexAttribPointer(0, 2, ctx.FLOAT, false, 0, 0)
        ctx.bindVertexArray(null)
        pendingLink = true
        return true
    }

    function finishLink(): boolean {
        const ctx = gl
        if (!ctx || !bgProg || !cardProg || !rimProg) return false
        const progs = [bgProg, cardProg, rimProg]
        if (parallel) {
            const k = parallel.COMPLETION_STATUS_KHR
            if (!progs.every((p) => ctx.getProgramParameter(p, k))) return false
        }
        pendingLink = false
        for (const p of progs) {
            if (!ctx.getProgramParameter(p, ctx.LINK_STATUS) && !ctx.isContextLost()) {
                const shaders = ctx.getAttachedShaders(p) || []
                for (const s of shaders) {
                    const log = ctx.getShaderInfoLog(s)
                    if (log) console.warn("GlitchCarousel shader:", log)
                }
                console.warn("GlitchCarousel link:", ctx.getProgramInfoLog(p))
                glFailed = true
                return false
            }
        }
        const common = ["uBuf", "uDev", "uFrame", "uBase", "uGrain", "uRim"]
        for (const n of common) UB[n] = ctx.getUniformLocation(bgProg, n)
        for (const n of ["uGrid", "uFrame", "uS", "uGlowW", "uGlowA", "uPhase"]) UR[n] = ctx.getUniformLocation(rimProg, n)
        const cardNames = [...common, "uM", "uExt", "uTex", "uMat", "uRad", "uCrop", "uCols", "uSeed", "uHSeed", "uHover", "uCover", "uReveal", "uAlpha", "uDark", "uVeil", "uLod", "uFrost", "uCA"]
        for (const n of cardNames) UC[n] = ctx.getUniformLocation(cardProg, n)
        ctx.useProgram(cardProg)
        ctx.uniform1i(UC.uTex, 0)
        ctx.uniform1i(UC.uRim, 1)
        ctx.useProgram(bgProg)
        ctx.uniform1i(UB.uRim, 1)
        ctx.disable(ctx.DEPTH_TEST)
        ctx.disable(ctx.CULL_FACE)
        ctx.blendFunc(ctx.ONE, ctx.ONE_MINUS_SRC_ALPHA)
        placeholderTex = PLACEHOLDERS.map((_, i) => uploadEntry({ tex: null, w: 0, h: 0, source: paintPlaceholder(doc, i), ready: true }))
        texBySrc.forEach((e) => {
            e.tex = null
            if (e.ready && e.source) uploadEntry(e)
        })
        glReady = true
        pendingResize = true
        return true
    }

    function uploadEntry(e: TexEntry): TexEntry {
        const ctx = gl
        if (!ctx || !e.source) return e
        try {
            const t = ctx.createTexture()
            ctx.bindTexture(ctx.TEXTURE_2D, t)
            ctx.pixelStorei(ctx.UNPACK_FLIP_Y_WEBGL, false)
            ctx.pixelStorei(ctx.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
            ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, ctx.RGBA, ctx.UNSIGNED_BYTE, e.source)
            ctx.generateMipmap(ctx.TEXTURE_2D)
            ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.LINEAR_MIPMAP_LINEAR)
            ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.LINEAR)
            ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE)
            ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE)
            e.tex = t
            const src = e.source as { width: number; height: number }
            e.w = src.width
            e.h = src.height
        } catch {
            e.tex = null
            e.ready = false
        }
        return e
    }

    function loadImage(src: string) {
        if (texBySrc.has(src)) return
        const e: TexEntry = { tex: null, w: 0, h: 0, source: null, ready: false }
        texBySrc.set(src, e)
        const img = new win.Image()
        img.crossOrigin = "anonymous"
        img.decoding = "async"
        img.onload = () => {
            if (destroyed || !texBySrc.has(src)) return
            const MAX = 1280
            // SVG images without intrinsic size report 0; fall back to a sane size
            const nw = img.naturalWidth || 1200
            const nh = img.naturalHeight || 800
            const k = Math.min(1, MAX / Math.max(nw, nh))
            let source: TexImageSource = img
            if (k < 1 || !img.naturalWidth) {
                const c = doc.createElement("canvas")
                c.width = Math.max(1, Math.round(nw * k))
                c.height = Math.max(1, Math.round(nh * k))
                const g = c.getContext("2d")
                if (g) {
                    g.imageSmoothingQuality = "high"
                    g.drawImage(img, 0, 0, c.width, c.height)
                    source = c
                }
            }
            e.source = source
            e.ready = true
            if (gl && glReady && !lost) uploadEntry(e)
            wake()
        }
        img.onerror = () => { e.ready = false }
        img.src = src
    }

    function syncImages() {
        const want = new Set(S.images.map((x) => x.src))
        want.forEach((src) => loadImage(src))
        texBySrc.forEach((e, src) => {
            if (!want.has(src)) {
                if (gl && e.tex) gl.deleteTexture(e.tex)
                texBySrc.delete(src)
            }
        })
    }

    const ro = new ResizeObserver((entries) => {
        for (const en of entries) { cssW = en.contentRect.width; cssH = en.contentRect.height }
        measureShown()
        pendingResize = true
        wake()
    })
    ro.observe(root)

    function measureShown() {
        if (!cssW) return
        const r = root.getBoundingClientRect()
        const s = clamp(r.width / cssW, 1, 2)
        if (Math.abs(s - shown) / shown > 0.05) { shown = s; pendingResize = true }
    }

    function applyResize() {
        pendingResize = false
        const dpr = Math.min(win.devicePixelRatio || 1, S.adv.pixelRatio) * shown * quality
        let w = Math.max(1, Math.round(cssW * dpr))
        let h = Math.max(1, Math.round(cssH * dpr))
        const px = w * h
        if (px > MAX_PIXELS) {
            const k = Math.sqrt(MAX_PIXELS / px)
            w = Math.max(1, Math.round(w * k))
            h = Math.max(1, Math.round(h * k))
        }
        if (w !== bufW || h !== bufH) { bufW = w; bufH = h; canvas.width = w; canvas.height = h }
    }

    function unit(): number { return Math.min(cssH, cssW / REF_ASPECT) / REF_H }
    function pitch(): number { return S.W + S.band.spacing * GAP_PER_STEP }
    function curlK() { return S.band.curl / 5 }
    function spreadK() { return 0.4 + 0.12 * S.band.spread }
    function xOf(s: number, p: number, a1: number, wk: number): number {
        const g0 = a1 * 0.83
        const g1 = a1 * 1.27
        const a = Math.abs(s) / p
        return s + Math.sign(s) * p * wk * smoothInt(g0, g1, a)
    }
    function halfVisibleRef(): number {
        const k = unit()
        return k > 0 ? cssW / 2 / k : REF_W / 2
    }

    function layout() {
        for (const d of draws) pool.push(d)
        draws.length = 0
        if (cssW <= 0 || cssH <= 0) return
        const k = unit()
        const P = pitch()
        const W = S.W
        const H = S.H
        const ck = curlK()
        const sk = spreadK()
        const a0 = S.adv.flatEnd * sk
        const a1 = Math.max(a0 + 0.05, S.adv.foldEnd * sk)
        const drop = (S.adv.drop / 100) * ck
        const riseK = (S.adv.rise / 100) * ck
        const wk = (S.adv.widen / 100) * ck
        const T0 = -H / 2 + (riseK * H) / 2

        const pl = S.placement
        const th = (pl.angle * Math.PI) / 180
        const tl = (pl.tilt * Math.PI) / 180
        const L = S.adv.lens
        const c = Math.cos(th)
        const sn = Math.sin(th)
        const rot = m3(c, -sn, 0, sn, c, 0, 0, 0, 1)
        const tilt = m3(L, 0, 0, 0, L * Math.cos(tl), 0, 0, -Math.sin(tl), L)
        const cx = cssW / 2 + (pl.x / 100) * cssW
        const cy = cssH / 2 + (pl.y / 100) * cssH
        const place = m3(k, 0, cx, 0, k, cy, 0, 0, 1)
        mul3(tilt, rot, T1)
        mul3(place, T1, Pre)
        ClipM.set([2 / cssW, 0, -1, 0, -2 / cssH, 1, 0, 0, 1])

        const reach = Math.hypot(cssW, cssH) / 2 / k + (Math.abs(pl.x) / 100) * (cssW / k) + (Math.abs(pl.y) / 100) * (cssH / k)
        const sMax = reach + 2 * P
        const halfVis = cssW / 2 / k
        const iLo = Math.floor((pos - sMax) / P)
        const iHi = Math.ceil((pos + sMax) / P)
        for (let i = iLo; i <= iHi; i++) {
            const s = i * P - pos
            const a = Math.abs(s) / P
            const xl = xOf(s - W / 2, P, a1, wk)
            const xr = xOf(s + W / 2, P, a1, wk)
            if (Math.min(Math.abs(xl), Math.abs(xr)) > reach + W) continue
            const f = smooth(a0, a1, a)
            const bottom = T0 + H * (1 - drop * f)
            const rise = H * Math.min(0.25, riseK * f * f + RISE_TAIL * ck * Math.max(0, a - a1))
            const topL = s < 0 ? T0 - rise : T0
            const topR = s > 0 ? T0 - rise : T0
            quad[0] = xl; quad[1] = topL
            quad[2] = xr; quad[3] = topR
            quad[4] = xr; quad[5] = bottom
            quad[6] = xl; quad[7] = bottom
            squareToQuad(quad, Hq)
            const d = pool.pop() || { i: 0, s: 0, Mclip: new Float64Array(9), Mcss: new Float64Array(9), absA: 0, onScreen: false }
            d.i = i
            d.s = s
            d.absA = a
            d.onScreen = Math.min(Math.abs(xl), Math.abs(xr)) < halfVis || xl * xr < 0
            mul3(Pre, Hq, d.Mcss)
            mul3(ClipM, d.Mcss, d.Mclip)
            draws.push(d)
        }
        draws.sort((p, q) => q.absA - p.absA)
    }

    function hitTest(): number | null {
        if (!ptrInside) return null
        return hitAt(ptrClientX, ptrClientY)
    }
    function hitAt(clientX: number, clientY: number): number | null {
        if (draws.length === 0) return null
        const r = root.getBoundingClientRect()
        if (r.width <= 0 || r.height <= 0) return null
        const x = ((clientX - r.left) / r.width) * cssW
        const y = ((clientY - r.top) / r.height) * cssH
        for (let n = draws.length - 1; n >= 0; n--) {
            const d = draws[n]
            if (!inv3(d.Mcss, Inv)) continue
            const w = Inv[6] * x + Inv[7] * y + Inv[8]
            if (w <= 0) continue
            const u = (Inv[0] * x + Inv[1] * y + Inv[2]) / w
            const v = (Inv[3] * x + Inv[4] * y + Inv[5]) / w
            if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return d.i
        }
        return null
    }

    function glideTau(): number { return 0.04 + 0.036 * S.glide }
    function autoplayOn(): boolean { return S.autoplay.play && !isReduced() }

    function stateOf(i: number): CardState {
        let c = cards.get(i)
        if (!c) {
            const instant = !S.glitch.reveal || isReduced()
            const atMount = !laidOut && (!S.entrance.animate || entranceDone)
            c = { reveal: instant || atMount ? 1 : -1, wait: 0, hover: 0, hoverOn: false, hSeed: seedCounter++, seed: seedCounter++ }
            cards.set(i, c)
        }
        return c
    }

    function step(dt: number): boolean {
        let moving = false
        const red = isReduced()
        if (!entranceDone) {
            if (entranceT < 0) entranceT = 0
            else entranceT += dt
        }
        if (S.look.drift > 0 && !red) phase = (phase + (dt * S.look.drift) / 5 / DRIFT_PERIOD) % 1

        const P = pitch()
        const settled = !dragging && Math.abs(target - pos) < 0.5
        if (autoplayOn() && settled && !ptrInside && entranceDone) {
            waitT += dt
            if (waitT >= S.autoplay.interval) {
                waitT = 0
                const dir = S.autoplay.direction === "left" ? 1 : -1
                target = (Math.round(target / P) + dir) * P
            }
        } else if (!settled || ptrInside) {
            waitT = 0
        }

        const tau = red ? 1e-3 : dragging ? DRAG_EASE : glideTau()
        const e = 1 - Math.exp(-dt / tau)
        const left = target - pos
        let stepPx = left * e
        const tail = 6 * dt
        if (Math.abs(left) <= tail) stepPx = left
        else if (Math.abs(stepPx) < tail) stepPx = Math.sign(left) * tail
        pos += stepPx
        if (Math.abs(target - pos) > 1e-3 || dragging) moving = true

        layout()

        if (ptrDirty || moving) {
            ptrDirty = false
            const h = S.glitch.hover && !dragging && (ptrType !== "touch" || dragId !== -1) ? hitTest() : null
            if (h !== hovered) {
                if (hovered !== null) {
                    const c = cards.get(hovered)
                    if (c) c.hoverOn = false
                }
                hovered = h
                if (h !== null) {
                    const c = stateOf(h)
                    if (c.hover <= 0) c.hSeed = seedCounter++
                    c.hoverOn = true
                }
            }
        }

        const half = halfVisibleRef() / P
        const st = S.entrance
        const rt = S.adv.revealTime
        const entering = !entranceDone && st.animate
        for (const d of draws) {
            const c = stateOf(d.i)
            if (c.reveal < 0) {
                if (red || !S.glitch.reveal) c.reveal = 1
                else if (entering) {
                    if (d.onScreen && entranceT >= st.delay + 0.25 + d.absA * st.stagger) c.reveal = 0
                    else if (d.onScreen) moving = true
                } else if (d.onScreen) {
                    c.wait += dt
                    if (c.wait >= REVEAL_DELAY) c.reveal = 0
                    moving = true
                }
            }
            if (c.reveal >= 0 && c.reveal < 1) {
                c.reveal = Math.min(1, c.reveal + dt / rt)
                moving = true
            }
            const want = c.hoverOn ? 1 : 0
            if (c.hover !== want) {
                if (red) c.hover = want
                else if (want > c.hover) c.hover = Math.min(1, c.hover + dt / S.adv.hoverBuild)
                else c.hover = Math.max(0, c.hover - dt / HOVER_CLEAR)
                moving = true
            }
        }
        if (draws.length) laidOut = true
        cards.forEach((c, i) => {
            const a = Math.abs(i * P - pos) / P
            if (a > half + 3 && !c.hoverOn) cards.delete(i)
        })

        if (!entranceDone) {
            const st2 = S.entrance
            const lastGate = st2.delay + 0.25 + (half + 1) * st2.stagger + rt + 0.6
            if (!st2.animate || red || entranceT >= lastGate) entranceDone = true
            else moving = true
        }
        return moving
    }

    function entranceAlpha(): number {
        const e = S.entrance
        if (entranceDone || !e.animate || isReduced()) return 1
        if (entranceT < 0) return 0
        const p = clamp((entranceT - e.delay) / 0.5, 0, 1)
        return p * p * (3 - 2 * p)
    }

    function contentOf(i: number): { entry: TexEntry; offY: number } | null {
        const useImages = S.images.length > 0
        const M = useImages ? S.images.length : placeholderTex.length
        if (M === 0) return null
        const idx = ((i % M) + M) % M
        let entry: TexEntry | undefined
        let offY = 0
        if (useImages) {
            const it = S.images[idx]
            const e = texBySrc.get(it.src)
            if (e && e.tex) entry = e
            offY = it.offsetY
        }
        if (!entry) entry = placeholderTex[idx % placeholderTex.length]
        if (!entry || !entry.tex) return null
        return { entry, offY }
    }

    function setCommon(ctx: WebGL2RenderingContext, U: Record<string, WebGLUniformLocation | null>) {
        ctx.uniform2f(U.uBuf, bufW, bufH)
        ctx.uniform1f(U.uDev, bufW / Math.max(1, cssW))
        ctx.uniform2f(U.uFrame, cssW, cssH)
        ctx.uniform3f(U.uBase, S.base[0], S.base[1], S.base[2])
        ctx.uniform1f(U.uGrain, S.look.grain * GRAIN_PER_STEP)
    }

    function drawRim(ctx: WebGL2RenderingContext) {
        const w = Math.max(2, Math.ceil(cssW / RIM_DIV) + 1)
        const h = Math.max(2, Math.ceil(cssH / RIM_DIV) + 1)
        ctx.activeTexture(ctx.TEXTURE1)
        ctx.bindTexture(ctx.TEXTURE_2D, rimTex)
        if (w !== rimW || h !== rimH) {
            rimW = w
            rimH = h
            ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA8, w, h, 0, ctx.RGBA, ctx.UNSIGNED_BYTE, null)
            ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.LINEAR)
            ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.LINEAR)
            ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE)
            ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE)
            ctx.bindFramebuffer(ctx.FRAMEBUFFER, rimFbo)
            ctx.framebufferTexture2D(ctx.FRAMEBUFFER, ctx.COLOR_ATTACHMENT0, ctx.TEXTURE_2D, rimTex, 0)
        }
        ctx.bindTexture(ctx.TEXTURE_2D, null)
        ctx.bindFramebuffer(ctx.FRAMEBUFFER, rimFbo)
        ctx.viewport(0, 0, w, h)
        ctx.useProgram(rimProg)
        const sUnit = Math.min(cssH, cssW / REF_ASPECT)
        const g = S.look.glow
        ctx.uniform2f(UR.uGrid, w, h)
        ctx.uniform2f(UR.uFrame, cssW, cssH)
        ctx.uniform1f(UR.uS, Math.max(1, sUnit))
        ctx.uniform1f(UR.uGlowW, Math.max(1e-3, GLOW_REACH * sUnit * Math.max(0.05, g / 5)))
        ctx.uniform1f(UR.uGlowA, clamp(g / 2.5, 0, 1))
        ctx.uniform1f(UR.uPhase, phase)
        ctx.drawArrays(ctx.TRIANGLES, 0, 3)
        ctx.bindFramebuffer(ctx.FRAMEBUFFER, null)
        ctx.bindTexture(ctx.TEXTURE_2D, rimTex)
        ctx.activeTexture(ctx.TEXTURE0)
    }

    function draw() {
        const ctx = gl
        if (!ctx || !glReady || lost || !bgProg || !cardProg) return
        if (pendingResize) applyResize()
        if (cssW <= 0 || cssH <= 0) return
        ctx.bindVertexArray(vao)
        ctx.disable(ctx.BLEND)
        drawRim(ctx)
        ctx.viewport(0, 0, bufW, bufH)

        ctx.useProgram(bgProg)
        setCommon(ctx, UB)
        ctx.drawArrays(ctx.TRIANGLES, 0, 3)

        const alpha = entranceAlpha()
        if (alpha > 0 && draws.length) {
            ctx.enable(ctx.BLEND)
            ctx.useProgram(cardProg)
            setCommon(ctx, UC)
            const k = unit()
            const devPerRef = k * (bufW / Math.max(1, cssW))
            const ext = 3 / Math.max(1e-3, devPerRef) + (S.look.aberration * CA_PER_STEP) / Math.max(1e-3, k) + 2
            ctx.uniform2f(UC.uExt, ext / S.W, ext / S.H)
            ctx.uniform2f(UC.uMat, S.W, S.H)
            ctx.uniform1f(UC.uRad, Math.min(S.radius, S.W / 2, S.H / 2))
            ctx.uniform1f(UC.uCols, S.glitch.columns)
            ctx.uniform1f(UC.uCover, S.glitch.coverage / 100)
            ctx.uniform1f(UC.uAlpha, alpha)
            ctx.uniform1f(UC.uDark, S.adv.blockDark / 100)
            ctx.uniform1f(UC.uVeil, S.adv.veilDark / 100)
            ctx.uniform1f(UC.uFrost, S.adv.frost / 100)
            ctx.uniform1f(UC.uCA, S.look.aberration * CA_PER_STEP)
            ctx.activeTexture(ctx.TEXTURE0)
            const boxAspect = S.W / S.H
            for (const d of draws) {
                const content = contentOf(d.i)
                if (!content) continue
                const c = stateOf(d.i)
                const en = content.entry
                ctx.bindTexture(ctx.TEXTURE_2D, en.tex)
                const ia = en.w / Math.max(1, en.h)
                let sx = 1, sy = 1, ox = 0, oy = 0
                if (ia > boxAspect) {
                    sx = boxAspect / ia
                    ox = (1 - sx) / 2
                } else {
                    sy = ia / boxAspect
                    oy = (1 - sy) * (clamp(50 - (content.offY / 250) * 50, 0, 100) / 100)
                }
                ctx.uniform4f(UC.uCrop, sx, sy, ox, oy)
                ctx.uniform1f(UC.uLod, Math.max(0, Math.log2(Math.max(en.w, en.h)) - 3))
                ctx.uniform1f(UC.uSeed, (c.seed % 997) + 0.5)
                ctx.uniform1f(UC.uHSeed, (c.hSeed % 997) + 0.5)
                ctx.uniform1f(UC.uHover, c.hover)
                ctx.uniform1f(UC.uReveal, c.reveal < 0 ? 0 : c.reveal)
                const m = d.Mclip
                colBuf[0] = m[0]; colBuf[1] = m[3]; colBuf[2] = m[6]
                colBuf[3] = m[1]; colBuf[4] = m[4]; colBuf[5] = m[7]
                colBuf[6] = m[2]; colBuf[7] = m[5]; colBuf[8] = m[8]
                ctx.uniformMatrix3fv(UC.uM, false, colBuf)
                ctx.drawArrays(ctx.TRIANGLES, 0, 6)
            }
        }
        ctx.bindVertexArray(null)
        if (!shownCanvas) {
            shownCanvas = true
            canvas.style.visibility = "visible"
            canvas.style.opacity = "1"
        }
    }

    function running() { return visible && pageVisible && !destroyed }
    function wake() {
        if (!running()) return
        if (timer) { win.clearTimeout(timer); timer = 0 }
        busy = true
        if (!raf) { lastTick = 0; raf = win.requestAnimationFrame(frame) }
    }
    function driftIdle(): boolean { return S.look.drift > 0 && S.look.glow > 0 && !isReduced() }

    function frame(now: number) {
        raf = 0
        if (!running()) return
        if (!gl && !glFailed) { if (!initGL()) glFailed = true }
        if (gl && pendingLink && !lost) finishLink()
        if (!glReady || lost) {
            if (!glFailed && !lost) raf = win.requestAnimationFrame(frame)
            return
        }
        if (lastTick > 0) {
            const g = now - lastTick
            if (g > 0 && g < 200) {
                gaps.push(g)
                if (gaps.length > 15) gaps.shift()
                const sorted = gaps.slice().sort((a, b) => a - b)
                period = sorted[sorted.length >> 1]
            }
        } else {
            lastStep = now - 1000 / 60
        }
        lastTick = now
        tickCount++
        const n60 = Math.max(1, Math.round(16.7 / period - 0.15))
        const every = busy ? n60 : n60 * 2
        if (tickCount % every === 0 || pendingResize) {
            const dt = clamp((now - lastStep) / 1000, 0, 0.1)
            lastStep = now
            busy = step(dt)
            draw()
            ladder()
        }
        if (busy || driftIdle() || pendingResize) {
            raf = win.requestAnimationFrame(frame)
        } else if (autoplayOn() && !ptrInside && !dragging) {
            const left = Math.max(0.05, S.autoplay.interval - waitT)
            timer = win.setTimeout(() => { timer = 0; waitT = S.autoplay.interval; wake() }, left * 1000)
        }
    }

    function ladder() {
        if (!busy) return
        const late = period > 16.7 * 1.35 && period > (1000 / 60) * 1.2
        if (late) {
            slowFrames++
            quickFrames = 0
            if (slowFrames > 24 && quality > MIN_QUALITY) {
                quality = Math.max(MIN_QUALITY, quality - 0.1)
                slowFrames = 0
                pendingResize = true
                raiseLocked = false
            }
        } else {
            slowFrames = 0
            quickFrames++
            if (quickFrames > 240 && quality < 1 && !raiseLocked) {
                quality = Math.min(1, quality + 0.1)
                quickFrames = 0
                pendingResize = true
                raiseLocked = true
            }
        }
    }

    const io = new IntersectionObserver((entries) => {
        for (const en of entries) visible = en.isIntersecting
        if (visible) wake()
    })
    io.observe(root)

    const onVis = () => { pageVisible = !doc.hidden; if (pageVisible) wake() }
    doc.addEventListener("visibilitychange", onVis)
    const onMotionPref = () => { pendingResize = true; wake() }
    if (reduced) {
        if (reduced.addEventListener) reduced.addEventListener("change", onMotionPref)
        else reduced.addListener(onMotionPref)
    }

    function scaleNow(): number {
        const r = root.getBoundingClientRect()
        return r.width > 0 ? cssW / r.width : 1
    }
    function setCursor() { root.style.cursor = S.interaction.drag ? (dragging ? "grabbing" : "grab") : "default" }

    const onPointerMove = (e: PointerEvent) => {
        ptrClientX = e.clientX
        ptrClientY = e.clientY
        ptrType = e.pointerType
        if (e.pointerType !== "touch") ptrInside = true
        ptrDirty = true
        if (dragId === e.pointerId) {
            const dx = (e.clientX - downX) * dragScale
            if (!dragging && Math.abs(dx) > 4) { dragging = true; dragMoved = true; setCursor() }
            if (dragging) {
                const k = unit()
                target = downTarget - (dx / Math.max(1e-3, k)) * (S.interaction.sensitivity / 5)
                const t = performance.now()
                samples.push({ t, p: target })
                while (samples.length > 2 && t - samples[0].t > 100) samples.shift()
            }
        }
        wake()
    }
    const onPointerDown = (e: PointerEvent) => {
        ptrClientX = e.clientX
        ptrClientY = e.clientY
        ptrType = e.pointerType
        ptrInside = true
        ptrDirty = true
        if (S.interaction.drag && e.button === 0) {
            dragId = e.pointerId
            downX = e.clientX
            downTarget = target
            dragScale = scaleNow()
            dragMoved = false
            samples.length = 0
            samples.push({ t: performance.now(), p: target })
            try { root.setPointerCapture(e.pointerId) } catch { /* best effort */ }
        } else if (e.pointerType === "touch") {
            dragId = e.pointerId
        }
        wake()
    }
    const endDrag = (e: PointerEvent) => {
        if (dragId !== e.pointerId) return
        if (dragging && samples.length >= 2 && !isReduced()) {
            const a = samples[0]
            const b = samples[samples.length - 1]
            const dtS = (b.t - a.t) / 1000
            if (dtS > 0.005 && performance.now() - b.t < 80) {
                const v = (b.p - a.p) / dtS
                target += (v * THROW_TIME * (S.glide / 5 + 0.2)) / 1.2
            }
        }
        dragging = false
        dragId = -1
        samples.length = 0
        if (e.pointerType === "touch") ptrInside = false
        ptrDirty = true
        setCursor()
        try { root.releasePointerCapture(e.pointerId) } catch { /* already released */ }
        wake()
    }
    const onPointerLeave = (e: PointerEvent) => {
        if (dragId === e.pointerId) return
        ptrInside = false
        ptrDirty = true
        wake()
    }
    const onClick = (e: MouseEvent) => {
        if (dragMoved) { e.preventDefault(); e.stopPropagation(); dragMoved = false; return }
        const hit = hitAt(e.clientX, e.clientY)
        if (hit === null) return
        target = hit * pitch()
        waitT = 0
        ptrDirty = true
        wake()
    }
    const onWheel = (e: WheelEvent) => {
        const mode = S.interaction.wheel
        if (mode === "off") return
        const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY)
        let d = 0
        if (horiz) d = e.deltaX
        else if (mode === "all") d = e.deltaY
        else if (e.shiftKey) d = e.deltaY
        if (!d) return
        e.preventDefault()
        const scaleLine = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? cssW : 1
        const k = unit()
        target += ((d * scaleLine) / Math.max(1e-3, k)) * (S.interaction.sensitivity / 5)
        ptrDirty = true
        wake()
    }

    root.addEventListener("pointermove", onPointerMove)
    root.addEventListener("pointerdown", onPointerDown)
    root.addEventListener("pointerup", endDrag)
    root.addEventListener("pointercancel", endDrag)
    root.addEventListener("pointerleave", onPointerLeave)
    root.addEventListener("click", onClick, true)
    root.addEventListener("wheel", onWheel, { passive: false })

    const onLost = (e: Event) => {
        e.preventDefault()
        lost = true
        glReady = false
        shownCanvas = false
        canvas.style.visibility = "hidden"
        canvas.style.opacity = "0"
        if (raf) { win.cancelAnimationFrame(raf); raf = 0 }
    }
    const onRestored = () => {
        lost = false
        gl = null
        glReady = false
        glFailed = false
        texBySrc.forEach((e) => (e.tex = null))
        wake()
    }
    canvas.addEventListener("webglcontextlost", onLost)
    canvas.addEventListener("webglcontextrestored", onRestored)

    syncImages()
    setCursor()
    wake()

    return {
        update(next: Settings) {
            const prevImages = S.images
            const prevAnimate = S.entrance.animate
            const prevPR = S.adv.pixelRatio
            S = next
            if (prevImages !== next.images) syncImages()
            if (prevPR !== next.adv.pixelRatio) pendingResize = true
            if (!next.entrance.animate && prevAnimate) entranceDone = true
            if (!next.glitch.reveal) cards.forEach((c) => (c.reveal = 1))
            if (!next.glitch.hover) cards.forEach((c) => (c.hoverOn = false))
            if (!next.interaction.drag && dragging) dragging = false
            setCursor()
            ptrDirty = true
            wake()
        },
        destroy() {
            destroyed = true
            if (raf) win.cancelAnimationFrame(raf)
            if (timer) win.clearTimeout(timer)
            ro.disconnect()
            io.disconnect()
            doc.removeEventListener("visibilitychange", onVis)
            if (reduced) {
                if (reduced.removeEventListener) reduced.removeEventListener("change", onMotionPref)
                else reduced.removeListener(onMotionPref)
            }
            root.removeEventListener("pointermove", onPointerMove)
            root.removeEventListener("pointerdown", onPointerDown)
            root.removeEventListener("pointerup", endDrag)
            root.removeEventListener("pointercancel", endDrag)
            root.removeEventListener("pointerleave", onPointerLeave)
            root.removeEventListener("click", onClick, true)
            root.removeEventListener("wheel", onWheel)
            canvas.removeEventListener("webglcontextlost", onLost)
            canvas.removeEventListener("webglcontextrestored", onRestored)
            const ctx = gl
            if (ctx && !ctx.isContextLost()) {
                texBySrc.forEach((e) => e.tex && ctx.deleteTexture(e.tex))
                placeholderTex.forEach((e) => e.tex && ctx.deleteTexture(e.tex))
                if (bgProg) ctx.deleteProgram(bgProg)
                if (cardProg) ctx.deleteProgram(cardProg)
                if (rimProg) ctx.deleteProgram(rimProg)
                if (rimTex) ctx.deleteTexture(rimTex)
                if (rimFbo) ctx.deleteFramebuffer(rimFbo)
            }
            texBySrc.clear()
        },
    }
}

export default function GlitchCarousel(props: GlitchCarouselProps) {
    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const engineRef = useRef<Engine | null>(null)

    const imagesKey = JSON.stringify((Array.isArray(props.images) ? props.images : []).map((it) => [imageOf(it), offsetOf(it)]))
    const settings = useMemo(
        () => mergeSettings(props),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [imagesKey, props.background, JSON.stringify(props.band), props.cardWidth, props.cardHeight, props.radius, JSON.stringify(props.look), JSON.stringify(props.placement), JSON.stringify(props.entrance), JSON.stringify(props.glitch), JSON.stringify(props.interaction), JSON.stringify(props.autoplay), props.glide, JSON.stringify(props.advanced)],
    )
    const settingsRef = useRef(settings)
    settingsRef.current = settings

    useEffect(() => {
        const root = rootRef.current
        const canvas = canvasRef.current
        if (!root || !canvas) return
        const eng = createEngine(root, canvas, settingsRef.current)
        engineRef.current = eng
        return () => { eng.destroy(); engineRef.current = null }
    }, [])
    useEffect(() => { if (engineRef.current) engineRef.current.update(settings) }, [settings])

    return (
        <div
            ref={rootRef}
            style={{
                position: "relative", width: "100%", height: "100%", aspectRatio: `${REF_W} / ${REF_H}`, overflow: "hidden",
                background: settings.background, touchAction: "pan-y", userSelect: "none", WebkitUserSelect: "none", WebkitTapHighlightColor: "transparent",
                ...props.style,
            }}
        >
            <canvas
                ref={canvasRef}
                aria-hidden
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", visibility: "hidden", opacity: 0, transition: "opacity 0.45s ease-out" }}
            />
        </div>
    )
}
