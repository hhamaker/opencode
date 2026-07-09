import { RGBA, TextAttributes, type OptimizedBuffer } from "@opentui/core"

export type Rgb = [number, number, number]

export type CrewMemberState = "working" | "done" | "waiting" | "retry"

export type CrewMember = {
  id: string
  name: string
  detail: string
  color: Rgb
  state: CrewMemberState
}

export type CrewStageTheme = {
  panel: Rgb
  border: Rgb
  text: Rgb
  textMuted: Rgb
  accent: Rgb
  error: Rgb
  success: Rgb
}

// pixel space: 1 cell = 1px wide, 2px tall (▀ upper=fg lower=bg)
export const SPRITE_W = 12
export const SPRITE_H = 11
export const STAGE_PX_ROWS = 14
export const STAGE_CELL_ROWS = STAGE_PX_ROWS / 2 // 7
export const NAME_ROW = STAGE_CELL_ROWS
export const DETAIL_ROW = STAGE_CELL_ROWS + 1
export const STAGE_HEIGHT = STAGE_CELL_ROWS + 2 // 9 cells
const ROPE_Y = 8
const SAG = 4
const MIN_SLOT = SPRITE_W + 2
const HUB_GAP = 5
const HUB_X = 1

// palette codes: . transparent, # outline, B body, L light, D dark, P pink
const CAT = [
  ".#........#.",
  "#B#......#B#",
  "#BBBBBBBBBB#",
  "#BBBBBBBBBB#",
  "#BBBBBBBBBB#",
  "#BBBBBBBBBB#",
  "#BPBBBBBBPB#",
  ".#BBBBBBBB#.",
  "#BBBBBBBBBB#",
  "#BB#BBBB#BB#",
  ".##########.",
]
const DOG = [
  "..########..",
  ".#BBBBBBBB#.",
  "#DBBBBBBBBD#",
  "#DBBBBBBBBD#",
  "#DBBBBBBBBD#",
  "#DBBBBBBBBD#",
  ".#BBLLLLBB#.",
  ".#BBLLLLBB#.",
  "#BBBBBBBBBB#",
  "#BB#BBBB#BB#",
  ".##########.",
]
const BUNNY = [
  ".#P#....#P#.",
  ".#P#....#P#.",
  ".#B#....#B#.",
  "#BBBBBBBBBB#",
  "#BBBBBBBBBB#",
  "#BBBBBBBBBB#",
  "#BPBBBBBBPB#",
  ".#BBBBBBBB#.",
  "#BBBBBBBBBB#",
  "#BB#BBBB#BB#",
  ".##########.",
]
const BEAR = [
  ".##......##.",
  "#BB#....#BB#",
  ".#BBBBBBBB#.",
  "#BBBBBBBBBB#",
  "#BBBBBBBBBB#",
  "#BBLLLLLLBB#",
  "#BBLLLLLLBB#",
  ".#BBBBBBBB#.",
  "#BBBBBBBBBB#",
  "#BB#BBBB#BB#",
  ".##########.",
]
const SPECIES = [CAT, DOG, BUNNY, BEAR]

const PINK: Rgb = [255, 158, 180]
const WHITE: Rgb = [250, 250, 250]
const INK: Rgb = [38, 36, 48]
const GOLD: Rgb = [255, 208, 80]

function hash(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0
  return Math.abs(h)
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]
}

export function toRgb(color: RGBA): Rgb {
  const [r, g, b] = color.toInts()
  return [r, g, b]
}

export class CrewStagePainter {
  private theme: CrewStageTheme = {
    panel: [20, 20, 28],
    border: [60, 60, 72],
    text: [230, 230, 235],
    textMuted: [140, 140, 150],
    accent: [180, 140, 255],
    error: [240, 90, 90],
    success: [120, 210, 140],
  }
  private crew: CrewMember[] = []
  private elapsed = 0
  private px: Rgb[] = []
  private pxWidth = 0
  private slots: { x: number; width: number }[] = []
  private overflow = 0

  setTheme(theme: CrewStageTheme) {
    this.theme = theme
  }

  setCrew(crew: CrewMember[]) {
    this.crew = crew
  }

  // maps a cell x coordinate to the crew index rendered there, if any
  hitTest(cellX: number) {
    const index = this.slots.findIndex((slot) => cellX >= slot.x && cellX < slot.x + slot.width)
    return index >= 0 && index < this.crew.length ? index : undefined
  }

  render(fb: OptimizedBuffer, deltaTime: number) {
    this.elapsed += deltaTime
    const width = fb.width
    this.pxWidth = width
    const panel = this.theme.panel
    if (this.px.length !== width * STAGE_PX_ROWS) this.px = Array.from({ length: width * STAGE_PX_ROWS }, () => panel)
    this.px.fill(panel)

    const panelColor = RGBA.fromInts(panel[0], panel[1], panel[2])
    fb.clear(panelColor)

    // layout: hub sprite, then one slot per member
    const available = width - (HUB_X + SPRITE_W + HUB_GAP)
    const slot = Math.max(MIN_SLOT, Math.min(20, Math.floor(available / Math.max(1, this.crew.length))))
    const fit = Math.max(1, Math.floor(available / slot))
    this.overflow = Math.max(0, this.crew.length - fit)
    const visibleCrew = this.crew.slice(0, fit)
    this.slots = visibleCrew.map((_, index) => ({
      x: HUB_X + SPRITE_W + HUB_GAP + index * slot + Math.max(0, Math.floor((slot - SPRITE_W) / 2)),
      width: slot,
    }))

    const hubCenter: [number, number] = [HUB_X + SPRITE_W / 2, ROPE_Y]
    const centers = this.slots.map((s): [number, number] => [s.x + SPRITE_W / 2, ROPE_Y])

    // rope: sagging bezier between consecutive critters, hub first
    const points = [hubCenter, ...centers]
    const rope = mix(this.theme.border, WHITE, 0.12)
    for (let i = 0; i + 1 < points.length; i++) {
      this.bezier(points[i], points[i + 1], rope)
    }
    // pulse dot traveling into each working member
    visibleCrew.forEach((member, index) => {
      if (member.state !== "working") return
      const t = (this.elapsed * 0.0009 + index * 0.37) % 1
      const [x, y] = this.bezierPoint(points[index], points[index + 1], t)
      this.set(x, y, mix(member.color, WHITE, 0.35))
      this.set(x - 1, y, member.color)
    })

    this.sprite(HUB_X, 0, hash("hub"), this.theme.accent, "working", this.elapsed, true)
    visibleCrew.forEach((member, index) => {
      const color = member.state === "retry" ? mix(member.color, this.theme.error, 0.6) : member.color
      this.sprite(this.slots[index].x, 0, hash(member.name), color, member.state, this.elapsed + hash(member.name) % 997, false)
    })

    this.flush(fb)

    // labels
    const bold = TextAttributes.BOLD
    const textColor = (rgb: Rgb) => RGBA.fromInts(rgb[0], rgb[1], rgb[2])
    fb.drawText("crew", HUB_X + 4, NAME_ROW, textColor(this.theme.textMuted), panelColor, bold)
    visibleCrew.forEach((member, index) => {
      const s = this.slots[index]
      const name = member.name.slice(0, s.width - 2)
      const nameX = s.x + Math.max(0, Math.floor((SPRITE_W - name.length) / 2))
      fb.drawText(name, nameX, NAME_ROW, textColor(member.color), panelColor, bold)
      const detail =
        member.detail.length > s.width - 1 ? member.detail.slice(0, s.width - 2) + "…" : member.detail
      const detailColor = member.state === "working" ? this.theme.text : this.theme.textMuted
      fb.drawText(detail, s.x, DETAIL_ROW, textColor(detailColor), panelColor)
    })
    if (this.overflow > 0) {
      const label = `+${this.overflow} more`
      fb.drawText(label, Math.max(0, width - label.length - 1), NAME_ROW, textColor(this.theme.textMuted), panelColor)
    }
  }

  private set(x: number, y: number, color: Rgb) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= this.pxWidth || y >= STAGE_PX_ROWS) return
    this.px[y * this.pxWidth + x] = color
  }

  private bezierPoint(a: [number, number], b: [number, number], t: number): [number, number] {
    const cx = (a[0] + b[0]) / 2
    const cy = Math.max(a[1], b[1]) + SAG
    const u = 1 - t
    return [u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]
  }

  private bezier(a: [number, number], b: [number, number], color: Rgb) {
    const steps = Math.max(8, Math.round(Math.abs(b[0] - a[0]) * 1.5))
    for (let i = 0; i <= steps; i++) {
      const [x, y] = this.bezierPoint(a, b, i / steps)
      this.set(x, y, color)
    }
  }

  private sprite(x: number, yTop: number, seed: number, body: Rgb, state: CrewMemberState, clock: number, crown: boolean) {
    const map = SPECIES[seed % SPECIES.length]
    const working = state === "working" || state === "retry"
    const bob = working && Math.floor(clock / 700) % 2 === 1 ? 1 : 0
    const y = yTop + (STAGE_PX_ROWS - SPRITE_H - 1) + bob - 1

    const outline = mix(body, INK, 0.62)
    const light = mix(body, WHITE, 0.55)
    const dark = mix(body, INK, 0.3)
    const faded = state === "waiting" ? 0.45 : 0

    for (let row = 0; row < SPRITE_H; row++) {
      const line = map[row]
      for (let col = 0; col < SPRITE_W; col++) {
        const code = line[col]
        if (code === ".") continue
        let color: Rgb =
          code === "#" ? outline : code === "L" ? light : code === "D" ? dark : code === "P" ? PINK : body
        if (faded) color = mix(color, this.theme.panel, faded)
        this.set(x + col, y + row, color)
      }
    }

    // eyes at rows 4-5, columns 3-4 and 7-8
    const eyeY = y + 4
    const blink = working && Math.floor(clock / 3100) % 8 === 7
    if (state === "done") {
      for (const ex of [3, 8]) {
        this.set(x + ex - 1, eyeY + 1, INK)
        this.set(x + ex, eyeY, INK)
        this.set(x + ex + 1, eyeY + 1, INK)
      }
      this.set(x + 5, eyeY + 3, PINK)
      this.set(x + 6, eyeY + 3, PINK)
    } else if (state === "waiting" || blink) {
      const closed = state === "waiting" ? mix(INK, this.theme.panel, 0.3) : INK
      for (const ex of [3, 7]) {
        this.set(x + ex, eyeY + 1, closed)
        this.set(x + ex + 1, eyeY + 1, closed)
      }
    } else {
      for (const ex of [3, 7]) {
        this.set(x + ex, eyeY, INK)
        this.set(x + ex + 1, eyeY, INK)
        this.set(x + ex, eyeY + 1, INK)
        this.set(x + ex + 1, eyeY + 1, INK)
        this.set(x + ex, eyeY, WHITE)
      }
    }

    if (state === "retry") {
      // worried brows
      this.set(x + 2, eyeY - 2, INK)
      this.set(x + 3, eyeY - 1, INK)
      this.set(x + 9, eyeY - 2, INK)
      this.set(x + 8, eyeY - 1, INK)
    }

    if (state === "waiting") {
      // drifting zZ pixels
      const drift = Math.floor(clock / 600) % 3
      const zColor = mix(this.theme.textMuted, WHITE, 0.3)
      this.set(x + SPRITE_W - 1, y - 1 - drift, zColor)
      this.set(x + SPRITE_W + 1, y - 3 - drift, zColor)
    }

    if (crown) {
      for (let i = 0; i < 5; i++) this.set(x + 4 + i, y - 1, GOLD)
      this.set(x + 4, y - 2, GOLD)
      this.set(x + 6, y - 2, GOLD)
      this.set(x + 8, y - 2, GOLD)
    }
  }

  private flush(fb: OptimizedBuffer) {
    const panel = this.theme.panel
    for (let cy = 0; cy < STAGE_CELL_ROWS; cy++) {
      for (let x = 0; x < this.pxWidth; x++) {
        const top = this.px[cy * 2 * this.pxWidth + x]
        const bottom = this.px[(cy * 2 + 1) * this.pxWidth + x]
        if (top === panel && bottom === panel) continue
        fb.setCell(
          x,
          cy,
          "▀",
          RGBA.fromInts(top[0], top[1], top[2]),
          RGBA.fromInts(bottom[0], bottom[1], bottom[2]),
        )
      }
    }
  }
}
