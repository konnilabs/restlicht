/** Punkt in der XZ-Ebene. Alle Abstände, Ausdehnungen und Radien verwenden dieselbe Einheit. */
export type Point = { x: number; z: number }
/** Achsenparalleles Rechteck mit Mittelpunkt (x, z), voller Breite w entlang X und voller Tiefe d entlang Z. */
export type Rect = Point & { w: number; d: number }

/**
 * Prüft eine Kreisscheibe mit Mittelpunkt (x, z) und positivem Radius.
 * Liefert true, wenn sie in kein Hindernis eindringt. Reine Berührung ist erlaubt.
 */
export function diskClear(solids: readonly Rect[], x: number, z: number, radius: number): boolean {
  for (const rect of solids) {
    const dx = Math.max(0, Math.abs(x - rect.x) - rect.w / 2)
    const dz = Math.max(0, Math.abs(z - rect.z) - rect.d / 2)
    if (dx * dx + dz * dz < radius * radius - 1e-10) return false
  }
  return true
}

/**
 * Ermittelt den ersten Kontakt der Strecke von a nach b mit dem Rechteck r.
 * expandX und expandZ erweitern die Halbausdehnungen in Weltkoordinaten.
 * @returns Streckenanteil zwischen 0 und 1, bei Start im Rechteck 0,
 * ohne Berührung Infinity.
 */
export function entry(a: Point, b: Point, r: Rect, expandX = 0, expandZ = 0) {
  const x = r.x - a.x,
    z = r.z - a.z,
    dx = b.x - a.x,
    dz = b.z - a.z
  const w = r.w / 2 + expandX,
    d = r.d / 2 + expandZ
  let lo = 0,
    hi = 1
  if (dx) {
    const s = x / dx,
      h = w / Math.abs(dx)
    lo = Math.max(lo, s - h)
    hi = Math.min(hi, s + h)
  } else if (Math.abs(x) > w) return Infinity
  if (dz) {
    const s = z / dz,
      h = d / Math.abs(dz)
    lo = Math.max(lo, s - h)
    hi = Math.min(hi, s + h)
  } else if (Math.abs(z) > d) return Infinity
  return lo <= hi ? lo : Infinity
}

/**
 * Liefert true, wenn eine Scheibe mit positivem Radius den gesamten Weg von
 * a nach b ohne Eindringen zurücklegen kann. Prüft auch abgerundete Ecken und
 * schmale Hindernisse zwischen den Endpunkten. Verändert die Positionen nicht.
 */
export function sweepClear(a: Point, b: Point, solids: readonly Rect[], radius: number) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const left = Math.min(a.x, b.x) - radius,
    right = Math.max(a.x, b.x) + radius
  const near = Math.min(a.z, b.z) - radius,
    far = Math.max(a.z, b.z) + radius
  const r = radius - 1e-10
  for (const rect of solids) {
    const w = rect.w / 2,
      d = rect.d / 2
    if (rect.x + w <= left || rect.x - w >= right || rect.z + d <= near || rect.z - d >= far) continue
    if (entry(a, b, rect, r, 0) < Infinity || entry(a, b, rect, 0, r) < Infinity) return false
    if (entry(a, b, rect, r, r) === Infinity) continue
    const l2 = dx * dx + dz * dz
    for (let i = 0; i < 4; i++) {
      const x = rect.x - a.x + (i & 1 ? w : -w)
      const z = rect.z - a.z + (i & 2 ? d : -d)
      const t = l2 ? Math.max(0, Math.min(1, (x * dx + z * dz) / l2)) : 0
      if ((x - t * dx) ** 2 + (z - t * dz) ** 2 < radius * radius - 1e-10) return false
    }
  }
  return true
}
