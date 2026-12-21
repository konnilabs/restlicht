import type { Rect as RectLike } from './types'
import type { CampaignLevel } from './campaign'
import type { Box3, DataTexture, InstancedMesh, Mesh } from 'three'

// Clip the view fan through the *actual* openings. Enlarging by 12 cm covers
// eye sway and wall reveals. Occlusion, never distance or quality, decides.
export class Visibility {
  revision = 0
  private size: number
  private cols: number
  private windows: (RectLike & { to: number })[][]
  private visible = new Set<number>()
  private updates: ((rooms: Set<number>) => void)[] = []
  constructor(private level: CampaignLevel) {
    const { rooms, portals } = level.campaign
    this.size = rooms[0].w
    this.cols = level.width / this.size
    this.windows = rooms.map(() => [])
    const join = (a: number, b: number, r: RectLike) => {
      this.windows[a].push({ ...r, to: b })
      this.windows[b].push({ ...r, to: a })
    }
    for (const p of portals) join(p.a, p.b, p)
    for (const w of level.walls)
      if (w.surface === 'glass') {
        join(this.room(w.x - 0.15, w.z - 0.15), this.room(w.x + 0.15, w.z + 0.15), w)
      }
  }
  private room(x: number, z: number) {
    if (x < 0 || z < 0 || x >= this.level.width || z >= this.level.depth) return -1
    return Math.floor(z / this.size) * this.cols + Math.floor(x / this.size)
  }
  update(x: number, z: number) {
    const next = new Set<number>([-1])
    const visit = (id: number, left: number, right: number) => {
      next.add(id)
      const r = this.level.campaign.rooms[id]
      for (const p of this.windows[id]) {
        const vertical = p.w < p.d
        const delta = vertical ? p.x - x : p.z - z
        if (delta * (vertical ? p.x - r.x : p.z - r.z) <= 0) continue
        const near = vertical ? p.z - z : p.x - x
        const half = (vertical ? p.d : p.w) / 2 + 0.12
        const a = Math.atan2(near - half, Math.abs(delta))
        const b = Math.atan2(near + half, Math.abs(delta))
        const axis = vertical ? (delta > 0 ? 0 : Math.PI) : delta > 0 ? Math.PI / 2 : -Math.PI / 2
        const sign = (vertical ? 1 : -1) * Math.sign(delta)
        const angle = axis + ((a + b) * sign) / 2
        const centre = angle + 2 * Math.PI * Math.round(((left + right) / 2 - angle) / (2 * Math.PI))
        const lo = Math.max(left, centre - (b - a) / 2),
          hi = Math.min(right, centre + (b - a) / 2)
        if (hi > lo) visit(p.to, lo, hi)
      }
    }
    // A portal directly behind a bobbing eye can straddle two cells.
    const origins = new Set<number>()
    for (const dx of [-0.08, 0.08]) for (const dz of [-0.08, 0.08]) origins.add(this.room(x + dx, z + dz))
    for (const id of origins) if (id !== -1) visit(id, -2 * Math.PI, 2 * Math.PI)
    if (next.size === this.visible.size && [...next].every((i) => this.visible.has(i))) return
    this.revision++
    this.visible = next
    for (const update of this.updates) update(next)
  }
  batch(mesh: Mesh, bounds: Box3) {
    const ids = this.level.campaign.rooms
      .filter(
        (r) =>
          r.x + r.w / 2 + 0.24 >= bounds.min.x &&
          r.x - r.w / 2 - 0.24 <= bounds.max.x &&
          r.z + r.d / 2 + 0.24 >= bounds.min.z &&
          r.z - r.d / 2 - 0.24 <= bounds.max.z
      )
      .map((r) => r.id)
    if (ids.length)
      this.updates.push((visible) => {
        mesh.visible = ids.some((i) => visible.has(i))
      })
  }
  /** Keep lighting rows in the same order as instanceMatrix across every submesh. */
  lighting(map: DataTexture, ids: number[]) {
    const data = map.image.data
    if (!(data instanceof Float32Array) || data.length !== ids.length * 16) throw Error('Ungültige Lichtdaten der Instanzen.')
    const source = data.slice()
    this.updates.push(visible => {
      let row = 0
      for (let i = 0; i < ids.length; ++i) {
        if (visible.has(ids[i])) data.set(source.subarray(i * 16, i * 16 + 16), row++ * 16)
      }
      map.needsUpdate = true
    })
  }
  instances(mesh: InstancedMesh, ids: number[]) {
    const attrs = [mesh.instanceMatrix, mesh.instanceColor!, ...Object.values(mesh.geometry.attributes).filter((a) => 'isInstancedBufferAttribute' in a)].filter(Boolean)
    const source = attrs.map((a) => a.array.slice())
    mesh.computeBoundingSphere()
    this.updates.push((visible) => {
      let n = 0
      for (let i = 0; i < ids.length; i++)
        if (visible.has(ids[i])) {
          attrs.forEach((attr, j) => {
            const s = attr.itemSize
            attr.array.set(source[j].subarray(i * s, i * s + s), n * s)
          })
          n++
        }
      mesh.count = n
      mesh.visible = n > 0
      for (const attr of attrs) attr.needsUpdate = true
    })
  }
  at(x: number, z: number) {
    return this.room(x, z)
  }
}
