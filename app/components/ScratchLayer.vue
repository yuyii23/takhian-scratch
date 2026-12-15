<script setup lang="ts">
import { drawPowder, rubAt, rubSegment, type Point } from '~/utils/powder'
import { allDigitsVisible, BASE_POWDER, RUB_POWDER, BRUSH_RATIO, countCoveredIn, digitHeight, digitRegions, MIN_STEP, roundCoord, RUB_ALPHA } from '~/utils/scratch'
import { digitSmudges } from '~/utils/smudge'
import { hashString } from '~/utils/rng'
import { MAX_STROKE_POINTS } from '~/utils/game'

const props = defineProps<{
  seed: string
  number: string
  strokes: number[][]
  disabled?: boolean
}>()

const emit = defineEmits<{
  strokeStart: []
  strokeMove: []
  strokeEnd: [points: number[]]
  complete: []
}>()

const wrap = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const fx = ref<HTMLCanvasElement | null>(null)

let ctx: CanvasRenderingContext2D | null = null
let powderC: HTMLCanvasElement | null = null
let rubC: HTMLCanvasElement | null = null
let rubCtx: CanvasRenderingContext2D | null = null
let digitC: HTMLCanvasElement | null = null
let tmpC: HTMLCanvasElement | null = null
let fxCtx: CanvasRenderingContext2D | null = null
let cssW = 0
let cssH = 0
let dpr = 1
let completed = false
let drawing = false
let alive = true
let activePointer: number | null = null
let last: Point | null = null
let stroke: number[] = []
let recordedPoints = 0
let lastMeasure = 0
let smokeTravel = 0
const FX_PAD = 48
const FX_UP = 0.6
const FX_DOWN = 1.7
const DIGIT_FONT = '"Rock Salt", "Charm", cursive'
const DIGIT_COLOR = '46,31,20'

const brush = () => Math.max(12, cssW * BRUSH_RATIO)
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

function offscreen(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

function setup() {
  const el = wrap.value
  const c = canvas.value
  if (!el || !c) return
  const rect = el.getBoundingClientRect()
  if (rect.width < 4 || rect.height < 4) return

  dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2)
  cssW = rect.width
  cssH = rect.height
  c.width = Math.round(cssW * dpr)
  c.height = Math.round(cssH * dpr)
  ctx = c.getContext('2d')
  if (!ctx) return

  powderC = offscreen(c.width, c.height)
  rubC = offscreen(c.width, c.height)
  digitC = offscreen(c.width, c.height)
  tmpC = offscreen(c.width, c.height)

  const pctx = powderC.getContext('2d')
  if (pctx) {
    pctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawPowder(pctx, cssW, cssH, hashString(props.seed))
  }
  rubCtx = rubC.getContext('2d', { willReadFrequently: true })
  rubCtx?.setTransform(dpr, 0, 0, dpr, 0, 0)

  drawDigits()
  recordedPoints = 0
  for (const s of props.strokes) replay(s)

  if (fx.value) {
    fx.value.width = Math.round((cssW + FX_PAD * 2) * dpr)
    fx.value.height = Math.round(cssH * (FX_UP + FX_DOWN) * dpr)
    fxCtx = fx.value.getContext('2d')
    fxCtx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  if (props.disabled) completed = true
  render()
  measure(true)
}

function replay(s: number[]) {
  if (!rubCtx) return
  let prev: Point | null = null
  for (let i = 0; i + 1 < s.length; i += 2) {
    const p = { x: (s[i] ?? 0) * cssW, y: (s[i + 1] ?? 0) * cssH }
    if (prev) rubSegment(rubCtx, prev, p, brush())
    else rubAt(rubCtx, p, brush())
    prev = p
    recordedPoints++
  }
}

function drawDigits() {
  if (!digitC || !tmpC) return
  const d = digitC.getContext('2d')
  const t = tmpC.getContext('2d')
  if (!d || !t) return
  const W = digitC.width
  const H = digitC.height
  d.clearRect(0, 0, W, H)

  const chars = props.number.split('')
  const n = chars.length
  if (!n) return
  const slot = digitHeight(n) * H
  const regions = digitRegions(n)
  const font = slot * 0.8
  const smudges = digitSmudges(hashString(props.seed), n)
  const OFF = W + 4000

  chars.forEach((ch, i) => {
    const m = smudges[i]
    const reg = regions[i]
    if (!m || !reg) return
    const cx = W / 2 + (m.dx / 100) * W
    const cy = (reg.y + reg.h / 2) * H

    t.setTransform(1, 0, 0, 1, 0, 0)
    t.globalCompositeOperation = 'source-over'
    t.clearRect(0, 0, W, H)
    t.setTransform(1, 0, 0, 1, -OFF, 0)
    t.translate(cx, cy)
    t.rotate((m.rot * Math.PI) / 180)
    t.transform(1, 0, Math.tan((m.skew * Math.PI) / 180), 1, 0, 0)
    t.scale(m.scale, m.scale)
    t.font = `${font}px ${DIGIT_FONT}`
    t.textAlign = 'center'
    t.textBaseline = 'middle'
    t.fillStyle = '#000'
    t.shadowBlur = font * m.blur * 2
    for (const [ox, oy, a] of [[0, 0, 0.9], [0.05, 0.08, 0.45], [-0.04, -0.07, 0.3]] as const) {
      t.shadowColor = `rgba(${DIGIT_COLOR},${a})`
      t.shadowOffsetX = OFF + ox * font
      t.shadowOffsetY = oy * font
      t.fillText(ch, 0, 0)
    }
    t.shadowColor = 'transparent'

    t.setTransform(1, 0, 0, 1, 0, 0)
    t.globalCompositeOperation = 'destination-in'
    const ang = (m.fadeAngle * Math.PI) / 180
    const L = font * 0.75
    const g = t.createLinearGradient(cx - Math.cos(ang) * L, cy - Math.sin(ang) * L, cx + Math.cos(ang) * L, cy + Math.sin(ang) * L)
    const keep = m.keep / 100
    g.addColorStop(0, 'rgba(0,0,0,1)')
    g.addColorStop(keep, 'rgba(0,0,0,1)')
    g.addColorStop(Math.min(1, keep + 0.28), 'rgba(0,0,0,0.32)')
    g.addColorStop(1, 'rgba(0,0,0,0.32)')
    t.fillStyle = g
    t.fillRect(0, 0, W, H)
    t.globalCompositeOperation = 'source-over'

    d.drawImage(tmpC!, 0, 0)
  })
}

function render() {
  if (!ctx || !powderC || !rubC || !digitC || !tmpC) return
  const t = tmpC.getContext('2d')
  if (!t) return
  const W = powderC.width
  const H = powderC.height
  t.setTransform(1, 0, 0, 1, 0, 0)

  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'source-over'
  ctx.clearRect(0, 0, W, H)
  ctx.globalAlpha = BASE_POWDER
  ctx.drawImage(powderC, 0, 0)
  ctx.globalAlpha = 1

  t.globalCompositeOperation = 'source-over'
  t.clearRect(0, 0, W, H)
  t.drawImage(powderC, 0, 0)
  t.globalCompositeOperation = 'destination-in'
  t.drawImage(rubC, 0, 0)
  ctx.globalAlpha = RUB_POWDER
  ctx.drawImage(tmpC, 0, 0)
  ctx.globalAlpha = 1

  t.globalCompositeOperation = 'source-over'
  t.clearRect(0, 0, W, H)
  t.drawImage(digitC, 0, 0)
  t.globalCompositeOperation = 'destination-in'
  t.drawImage(rubC, 0, 0)
  t.drawImage(powderC, 0, 0)
  t.globalCompositeOperation = 'source-over'
  ctx.drawImage(tmpC, 0, 0)
}

function rubbed(): number[] {
  if (!rubCtx || !rubC) return []
  const { width, height } = rubC
  const data = rubCtx.getImageData(0, 0, width, height).data
  return digitRegions(props.number.length).map((r) => {
    const total = countCoveredIn(data, width, height, r, 2, 0)
    return total ? countCoveredIn(data, width, height, r, 2, RUB_ALPHA) / total : 0
  })
}

function measure(force = false) {
  if (completed) return
  const now = performance.now()
  if (!force && now - lastMeasure < 90) return
  lastMeasure = now
  if (allDigitsVisible(rubbed())) {
    completed = true
    endStroke()
    smokeBurst()
    emit('complete')
  }
}

function local(e: PointerEvent): Point {
  const r = canvas.value!.getBoundingClientRect()
  return { x: ((e.clientX - r.left) / r.width) * cssW, y: ((e.clientY - r.top) / r.height) * cssH }
}

function record(p: Point) {
  if (recordedPoints >= MAX_STROKE_POINTS) return
  stroke.push(roundCoord(p.x / cssW), roundCoord(p.y / cssH))
  recordedPoints++
}

function onDown(e: PointerEvent) {
  if (props.disabled || completed || !rubCtx || activePointer !== null) return
  e.preventDefault()
  canvas.value?.setPointerCapture(e.pointerId)
  activePointer = e.pointerId
  drawing = true
  const p = local(e)
  last = p
  stroke = []
  smokeTravel = 0
  record(p)
  rubAt(rubCtx, p, brush())
  render()
  spawn(p, 4)
  smoke(p)
  emit('strokeStart')
}

function onMove(e: PointerEvent) {
  if (!drawing || !rubCtx || e.pointerId !== activePointer) return
  e.preventDefault()
  let moved = 0
  const coalesced = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : []
  for (const ev of coalesced.length ? coalesced : [e]) {
    const p = local(ev)
    const dist = last ? Math.hypot(p.x - last.x, p.y - last.y) : 0
    if (!last || dist < MIN_STEP) continue
    rubSegment(rubCtx, last, p, brush())
    record(p)
    last = p
    moved += dist
  }
  if (!last || moved === 0) return
  render()
  spawn(last, 2)
  smokeTravel += moved
  if (smokeTravel >= brush() * 0.7) {
    smokeTravel = 0
    smoke(last)
  }
  emit('strokeMove')
  measure()
}

function endStroke() {
  if (!drawing) return
  drawing = false
  activePointer = null
  last = null
  if (stroke.length >= 2) emit('strokeEnd', stroke)
  stroke = []
}

function onUp(e: PointerEvent) {
  if (e.pointerId !== activePointer) return
  endStroke()
  measure(true)
}

interface Particle { x: number, y: number, vx: number, vy: number, life: number, max: number, r: number }
interface Puff { x: number, y: number, vx: number, vy: number, life: number, max: number, r0: number, r1: number, phase: number, alpha: number, r: number, a: number }
const particles: Particle[] = []
const puffs: Puff[] = []
const MAX_PUFFS = 48
const SMOKE_SHADE = 1.25
let raf = 0
let lastTs = 0
let smokeSprite: HTMLCanvasElement | null = null
let shadeSprite: HTMLCanvasElement | null = null

const fxTop = () => cssH * FX_UP

function makeSprite(stops: [number, string][]): HTMLCanvasElement {
  const s = document.createElement('canvas')
  s.width = s.height = 64
  const c = s.getContext('2d')
  if (c) {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    for (const [at, color] of stops) g.addColorStop(at, color)
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  }
  return s
}

function sprite(): HTMLCanvasElement {
  smokeSprite ??= makeSprite([[0, 'rgba(244,237,224,1)'], [0.4, 'rgba(238,230,214,0.55)'], [1, 'rgba(232,222,204,0)']])
  return smokeSprite
}

function shade(): HTMLCanvasElement {
  shadeSprite ??= makeSprite([[0, 'rgba(96,82,66,0.9)'], [0.5, 'rgba(104,90,72,0.45)'], [1, 'rgba(110,96,78,0)']])
  return shadeSprite
}

function run() {
  if (!raf) raf = requestAnimationFrame(tick)
}

function spawn(p: Point, n: number) {
  if (!fxCtx || reducedMotion() || particles.length > 160) return
  for (let i = 0; i < n; i++) {
    particles.push({
      x: p.x + FX_PAD + (Math.random() - 0.5) * brush(),
      y: p.y + fxTop() + (Math.random() - 0.5) * brush() * 0.6,
      vx: (Math.random() - 0.5) * 0.6,
      vy: Math.random() * 0.4,
      life: 0,
      max: 40 + Math.random() * 40,
      r: 0.6 + Math.random() * 1.6,
    })
  }
  run()
}

function smoke(p: Point, n = 1, alpha = 0.42) {
  if (!fxCtx || reducedMotion()) return
  const b = brush()
  for (let i = 0; i < n && puffs.length < MAX_PUFFS; i++) {
    puffs.push({
      x: p.x + FX_PAD + (Math.random() - 0.5) * b,
      y: p.y + fxTop() + (Math.random() - 0.5) * b * 0.5,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -(0.6 + Math.random() * 0.6),
      life: 0,
      max: 80 + Math.random() * 70,
      r0: b * (0.5 + Math.random() * 0.3),
      r1: b * (2.2 + Math.random() * 1.4),
      phase: Math.random() * Math.PI * 2,
      r: 0,
      a: 0,
      alpha: alpha * (0.7 + Math.random() * 0.6),
    })
  }
  run()
}

function smokeBurst() {
  for (let i = 0; i < 10; i++) {
    smoke({ x: cssW * (0.15 + Math.random() * 0.7), y: cssH * (0.1 + Math.random() * 0.8) }, 1, 0.5)
  }
}

function tick(ts: number) {
  const f = fxCtx
  const c = fx.value
  if (!f || !c) { raf = 0; lastTs = 0; return }
  const dt = lastTs ? Math.min(3, (ts - lastTs) / 16.667) : 1
  lastTs = ts
  f.setTransform(1, 0, 0, 1, 0, 0)
  f.clearRect(0, 0, c.width, c.height)
  f.setTransform(dpr, 0, 0, dpr, 0, 0)

  const dark = shade()
  for (let i = puffs.length - 1; i >= 0; i--) {
    const s = puffs[i]!
    s.life += dt
    if (s.life >= s.max) { puffs.splice(i, 1); continue }
    const t = s.life / s.max
    s.vy *= 0.994 ** dt
    s.x += (s.vx + Math.sin(s.phase + s.life * 0.05) * 0.22) * dt
    s.y += s.vy * dt
    s.r = s.r0 + (s.r1 - s.r0) * (1 - (1 - t) ** 2)
    s.a = s.alpha * Math.min(1, t / 0.15) * (1 - t) ** 1.4
    const sr = s.r * 1.15
    f.globalAlpha = Math.min(1, s.a * SMOKE_SHADE)
    f.drawImage(dark, s.x - sr, s.y - sr + s.r * 0.18, sr * 2, sr * 2)
  }
  const img = sprite()
  for (const s of puffs) {
    f.globalAlpha = s.a
    f.drawImage(img, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2)
  }
  f.globalAlpha = 1

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i]!
    pt.life += dt
    pt.vy += 0.06 * dt
    pt.vx *= 0.98 ** dt
    pt.x += pt.vx * dt
    pt.y += pt.vy * dt
    if (pt.life >= pt.max) { particles.splice(i, 1); continue }
    f.fillStyle = `rgba(246,239,226,${(1 - pt.life / pt.max) * 0.85})`
    f.beginPath()
    f.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2)
    f.fill()
  }

  if (particles.length || puffs.length) raf = requestAnimationFrame(tick)
  else { raf = 0; lastTs = 0 }
}

let ro: ResizeObserver | null = null
let lastSize = ''
let resizeTimer: ReturnType<typeof setTimeout> | undefined

function scheduleSetup() {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    if (drawing) scheduleSetup()
    else setup()
  }, 140)
}

onMounted(() => {
  setup()
  document.fonts?.load(`40px ${DIGIT_FONT.split(',')[0]}`, '0123456789').then(() => {
    if (!alive) return
    drawDigits()
    render()
  }).catch(() => { })
  ro = new ResizeObserver(() => {
    const r = wrap.value?.getBoundingClientRect()
    if (!r) return
    const key = `${Math.round(r.width)}x${Math.round(r.height)}`
    if (key === lastSize) return
    lastSize = key
    scheduleSetup()
  })
  if (wrap.value) ro.observe(wrap.value)
})

onBeforeUnmount(() => {
  alive = false
  ro?.disconnect()
  clearTimeout(resizeTimer)
  if (raf) cancelAnimationFrame(raf)
})
</script>

<template>
  <div ref="wrap" class="scratch">
    <canvas
      ref="canvas"
      class="scratch__canvas"
      :class="{ 'is-disabled': disabled }"
      role="img"
      aria-label="ผงแป้งบนลำต้น ใช้นิ้วหรือเมาส์ลูบให้แป้งเข้มขึ้นจนเลขปรากฏ"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @lostpointercapture="onUp"
      @contextmenu.prevent
    />
    <canvas ref="fx" class="scratch__fx" aria-hidden="true" />
  </div>
</template>

<style scoped>
.scratch {
  position: absolute;
  inset: 0;
}
.scratch__canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  cursor: grab;
}
.scratch__canvas:active { cursor: grabbing; }
.scratch__canvas.is-disabled { pointer-events: none; }
.scratch__fx {
  position: absolute;
  left: -48px;
  top: -60%;
  width: calc(100% + 96px);
  height: 230%;
  pointer-events: none;
}
</style>
