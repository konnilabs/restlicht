import { Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { recessedFloor } from '../src/floor'
import { levels } from '../src/levels'
import { drains } from '../src/tunnels'

it('spart die drei Bodenabläufe bis an die Rahmen aus und hält die Betontextur durchgehend', () => {
  const { width, depth } = levels[2]
  const geometry = recessedFloor(width, depth, 0.105, drains)
    .rotateX(-Math.PI / 2)
    .translate(width / 2, 0, depth / 2)
  const floor = new Mesh(geometry)
  const cast = (x: number, z: number) =>
    new Raycaster(new Vector3(x, 1, z), new Vector3(0, -1, 0)).intersectObject(floor)[0]
  for (const { x, z, w, d } of drains) {
    expect(cast(x, z)).toBeUndefined()
    for (const [dx, dz] of [[-w / 2, 0], [w / 2, 0], [0, -d / 2], [0, d / 2]]) {
      expect(cast(x + dx * 0.99, z + dz * 0.99)).toBeUndefined()
      const a = x + dx * 1.01, b = z + dz * 1.01
      const hit = cast(a, b)
      expect(hit?.uv?.x).toBeCloseTo(a / width, 6)
      expect(hit?.uv?.y).toBeCloseTo(1 - b / depth, 6)
    }
  }
  // Integrate all triangles. Missing or doubled floor sections would leave
  // a different area even if the ray samples above avoided the defect.
  const indices = geometry.index!.array
  const p = geometry.attributes.position
  let area = 0
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2]
    area += ((p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a))
      - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a))) / 2
  }
  expect(area).toBeCloseTo(width * depth - drains.reduce((a, r) => a + r.w * r.d, 0), 4)
})
