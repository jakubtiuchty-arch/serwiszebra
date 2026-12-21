// Pięć ikon panelu Zebry (te same we wszystkich drukarkach ZT2xx/ZT4xx), rysowane w kodzie; przeniesione z modelu ZT231.

export const IKONY = ['status', 'pause', 'data', 'supplies', 'network'] as const
export type Ikona = (typeof IKONY)[number]

export const ikona = (c: CanvasRenderingContext2D, n: Ikona, x: number, y: number, s: number, kol: string) => {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.fillStyle = c.strokeStyle = kol
  c.lineWidth = 0.09
  if (n === 'status') {
    c.beginPath()
    c.roundRect(-0.47, -0.47, 0.94, 0.94, 0.16)
    c.stroke()
    c.beginPath()
    c.moveTo(0, -0.34)
    c.lineTo(0.34, 0)
    c.lineTo(0, 0.34)
    c.lineTo(-0.34, 0)
    c.fill()
  }
  if (n === 'pause') {
    c.beginPath()
    c.roundRect(-0.42, -0.47, 0.29, 0.94, 0.05)
    c.roundRect(0.13, -0.47, 0.29, 0.94, 0.05)
    c.fill()
  }
  if (n === 'data') {
    c.beginPath()
    c.roundRect(-0.54, -0.3, 1.02, 0.76, 0.1)
    c.stroke()
    c.beginPath()
    c.moveTo(-0.54, -0.3)
    c.lineTo(-0.46, -0.45)
    c.lineTo(-0.12, -0.45)
    c.lineTo(-0.05, -0.3)
    c.stroke()
    c.beginPath()
    c.moveTo(-0.14, 0.22)
    c.lineTo(-0.14, -0.2)
    c.lineTo(0.0, -0.06)
    c.lineTo(0.38, -0.5)
    c.lineTo(0.54, -0.36)
    c.lineTo(0.14, 0.08)
    c.lineTo(0.28, 0.22)
    c.fill()
  }
  if (n === 'supplies') {
    c.beginPath()
    c.arc(-0.3, 0.14, 0.31, 0, 7)
    c.stroke()
    c.beginPath()
    c.arc(-0.3, 0.14, 0.14, 0, 7)
    c.fill()
    c.beginPath()
    c.moveTo(-0.42, -0.26)
    c.bezierCurveTo(-0.2, -0.62, 0.12, -0.56, 0.2, -0.28)
    c.bezierCurveTo(0.26, -0.06, 0.4, -0.04, 0.68, -0.06)
    c.lineTo(0.44, 0.46)
    c.lineTo(0.02, 0.46)
    c.bezierCurveTo(0.22, 0.1, 0.06, -0.3, -0.42, -0.26)
    c.fill()
    c.globalCompositeOperation = 'destination-out'
    c.lineWidth = 0.05
    for (const d of [0, 0.12, 0.24]) {
      c.beginPath()
      c.moveTo(0.22 + d, 0.4)
      c.lineTo(0.36 + d, 0.06)
      c.stroke()
    }
  }
  if (n === 'network') {
    c.beginPath()
    c.roundRect(-0.17, -0.5, 0.34, 0.34, 0.06)
    c.roundRect(-0.5, 0.14, 0.34, 0.34, 0.06)
    c.roundRect(0.16, 0.14, 0.34, 0.34, 0.06)
    c.rect(-0.04, -0.2, 0.08, 0.2)
    c.rect(-0.37, -0.02, 0.74, 0.08)
    c.rect(-0.37, -0.02, 0.08, 0.2)
    c.rect(0.29, -0.02, 0.08, 0.2)
    c.fill()
  }
  c.restore()
}
