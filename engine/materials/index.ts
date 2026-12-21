/** Linear diffuse albedo, surface roughness, metallic fraction and highlight weight, each in [0, 1]. */
export interface SurfaceLight {
  readonly albedo: number
  readonly roughness: number
  readonly metalness: number
  readonly reflectance: number
}

/** Foot contact envelope. Zero ringHz and splash disable resonant and wet layers respectively. */
export interface StepProfile {
  readonly attackMs: number
  readonly grain: number
  readonly brush: number
  readonly peak: number
  readonly ringHz: number
  readonly splash: number
}

/** Optional contact coefficients. Reading these values never changes simulation behaviour. */
export interface ContactPhysics {
  readonly friction: number
  readonly restitution: number
}

/** A renderer-independent profile. Only walkable surfaces need a step profile. */
export interface MaterialProfile {
  readonly light: SurfaceLight
  readonly step?: StepProfile
  readonly physics?: ContactPhysics
}

/** Validated profile with the original, stable game-defined identifier. */
export type Surface<Id extends string = string> = MaterialProfile & { readonly id: Id }

/** Frozen, directly addressable profiles. Each entry retains its own literal ID. */
export type MaterialCatalog<Id extends string> = { readonly [K in Id]: Surface<K> }

function object(value: unknown, path: string, fields?: readonly string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid object at ' + path)
  if (fields) {
    for (const key of Object.keys(value)) {
      if (!fields.includes(key)) throw Error('Unknown field ' + path + '.' + key)
    }
  }
}

function range(value: number, path: string, min = 0, max = 1) {
  if (!Number.isFinite(value) || value < min || value > max) throw Error('Invalid value at ' + path)
}

/**
 * Check a version 1 JSON or TypeScript catalog once at load time. Throws on an
 * unknown version, empty catalog, unknown field or invalid value. The returned
 * snapshot is independent of subsequent edits to the source object.
 */
export function defineMaterials<Id extends string>(source: {
  readonly version: number
  readonly profiles: Readonly<Record<Id, MaterialProfile>>
}): MaterialCatalog<Id> {
  object(source, 'materials', ['version', 'profiles'])
  if (source.version !== 1) throw Error('Unsupported material catalog version')
  object(source.profiles, 'profiles')
  const ids = Object.keys(source.profiles) as Id[]
  if (!ids.length) throw Error('Empty material catalog')
  const catalog: Record<string, Surface> = Object.create(null)
  for (const id of ids) {
    if (!/^[A-Za-z][A-Za-z0-9._-]*$/.test(id)) throw Error('Invalid material ID: ' + id)
    const profile = source.profiles[id]
    object(profile, id, ['light', 'step', 'physics'])
    const { light, step, physics } = profile
    const lightFields = ['albedo', 'roughness', 'metalness', 'reflectance'] as const
    object(light, id + '.light', lightFields)
    for (const field of lightFields) range(light[field], id + '.light.' + field)
    if (step !== undefined) {
      object(step, id + '.step', ['attackMs', 'grain', 'brush', 'peak', 'ringHz', 'splash'])
      range(step.attackMs, id + '.step.attackMs', 0.1, 100)
      range(step.ringHz, id + '.step.ringHz', 0, 4000)
      for (const field of ['grain', 'brush', 'peak', 'splash'] as const) range(step[field], id + '.step.' + field)
    }
    if (physics !== undefined) {
      object(physics, id + '.physics', ['friction', 'restitution'])
      range(physics.friction, id + '.physics.friction')
      range(physics.restitution, id + '.physics.restitution')
    }
    catalog[id] = Object.freeze({
      id,
      light: Object.freeze({ ...light }),
      step: step && Object.freeze({ ...step }),
      physics: physics && Object.freeze({ ...physics }),
    })
  }
  return Object.freeze(catalog) as MaterialCatalog<Id>
}

/** A local override in horizontal world coordinates. Last matching layer wins. */
export interface SurfaceLayer<Id extends string> {
  readonly surface: Surface<Id>
  readonly contains: (x: number, z: number) => boolean
}

/**
 * Resolve the material under a point with no per-query allocations or renderer
 * dependency. The caller supplies masks for its own geometry, e.g. a metal
 * grate above a water film. Layers are evaluated from the top down.
 */
export function surfaceQuery<Id extends string>(base: Surface<Id>, layers: readonly SurfaceLayer<Id>[] = []) {
  const ordered = [...layers].reverse()
  return (x: number, z: number): Surface<Id> => {
    for (let i = 0; i < ordered.length; i++) {
      if (ordered[i].contains(x, z)) return ordered[i].surface
    }
    return base
  }
}
