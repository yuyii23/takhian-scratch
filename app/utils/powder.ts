import { mulberry32 } from './rng'
import { SCRATCH_STRENGTH, STAMP_SPACING, stampCount } from './scratch'

export interface Point { x: number, y: number }

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

export function drawPowder(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number): void {
  const rnd = mulberry32(seed)
  ctx.save()
  ctx.globalCompositeOperation = 'source-over'
  ctx.clearRect(0, 0, w, h)

  const steps = 7
  const cx = w / 2
  const left: Point[] = []
  const right: Point[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const y = h * (0.09 + t * 0.82)
    const spread = (w / 2) * (0.42 + 0.3 * smooth(0, 0.45, t))
    left.push({ x: cx - spread + (rnd() - 0.5) * w * 0.05, y })
    right.push({ x: cx + spread + (rnd() - 0.5) * w * 0.05, y })
  }
  const outline = [...right, ...left.reverse()]
  const mid = (p: Point, q: Point): Point => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 })
  const n = outline.length
  const start = mid(outline[n - 1]!, outline[0]!)
  const trace = () => {
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    for (let i = 0; i < n; i++) {
      const p = outline[i]!
      const m = mid(p, outline[(i + 1) % n]!)
      ctx.quadraticCurveTo(p.x, p.y, m.x, m.y)
    }
    ctx.closePath()
  }

  const scale = ctx.getTransform().a || 1
  const off = w + 400
  ctx.save()
  ctx.shadowColor = 'rgb(244,238,227)'
  ctx.shadowBlur = Math.max(6, w * 0.14) * scale
  ctx.shadowOffsetX = off * scale
  ctx.translate(-off, 0)
  trace()
  ctx.fillStyle = '#000'
  ctx.fill()
  ctx.restore()

  ctx.globalCompositeOperation = 'source-atop'

  const shade = ctx.createLinearGradient(0, 0, w, 0)
  shade.addColorStop(0, 'rgba(206,193,170,0.4)')
  shade.addColorStop(0.3, 'rgba(206,193,170,0)')
  shade.addColorStop(0.55, 'rgba(255,255,255,0.3)')
  shade.addColorStop(0.75, 'rgba(206,193,170,0)')
  shade.addColorStop(1, 'rgba(200,186,162,0.45)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, w, h)

  for (let i = 0; i < 14; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const r = w * (0.18 + rnd() * 0.28)
    const light = rnd() > 0.45
    const a = light ? 0.1 + rnd() * 0.1 : 0.05 + rnd() * 0.06
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, light ? `rgba(255,253,247,${a})` : `rgba(196,182,158,${a})`)
    g.addColorStop(1, light ? 'rgba(255,253,247,0)' : 'rgba(196,182,158,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  ctx.lineCap = 'round'
  for (let i = 0; i < 7; i++) {
    const x = w * (0.2 + rnd() * 0.6)
    const y0 = h * (0.05 + rnd() * 0.25)
    const y1 = h * (0.6 + rnd() * 0.35)
    ctx.strokeStyle = rnd() > 0.4 ? `rgba(255,255,255,${0.05 + rnd() * 0.06})` : `rgba(190,176,152,${0.04 + rnd() * 0.04})`
    ctx.lineWidth = w * (0.05 + rnd() * 0.09)
    ctx.beginPath()
    ctx.moveTo(x, y0)
    ctx.bezierCurveTo(x + (rnd() - 0.5) * w * 0.08, (y0 * 2 + y1) / 3, x + (rnd() - 0.5) * w * 0.08, (y0 + y1 * 2) / 3, x + (rnd() - 0.5) * w * 0.06, y1)
    ctx.stroke()
  }

  const grains = Math.round((w * h) / 45)
  for (let i = 0; i < grains; i++) {
    ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${0.05 + rnd() * 0.07})` : `rgba(176,162,138,${0.03 + rnd() * 0.05})`
    ctx.beginPath()
    ctx.arc(rnd() * w, rnd() * h, 0.3 + rnd() * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function rubAt(ctx: CanvasRenderingContext2D, p: Point, r: number, strength = SCRATCH_STRENGTH): void {
  ctx.save()
  ctx.globalCompositeOperation = 'source-over'
  const g = ctx.createRadialGradient(p.x, p.y, r * 0.25, p.x, p.y, r)
  g.addColorStop(0, `rgba(255,255,255,${strength})`)
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function rubSegment(ctx: CanvasRenderingContext2D, a: Point, b: Point, r: number, strength = SCRATCH_STRENGTH): void {
  const ideal = Math.hypot(b.x - a.x, b.y - a.y) / (r * STAMP_SPACING)
  const n = stampCount(ideal, 1)
  const each = 1 - (1 - strength) ** (ideal / n)
  for (let i = 1; i <= n; i++) {
    const t = i / n
    rubAt(ctx, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, r, each)
  }
}
