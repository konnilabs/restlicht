import { loadLightingBake } from '../src/lightingBake'
import { renderCampaign } from '../src/renderCampaign'
import type { CampaignLevel } from '../src/campaign'
// Dev-only contact sheets. The game itself has no camera overrides.
import { buildTunnels } from '../src/tunnels'
import { buildAirport } from '../src/airport'
import { View } from '../src/view'
import { buildOffice } from '../src/office'
import { levels, pose } from '../src/levels'
import { clearAt } from '../src/sim'
import '../src/style.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
const v = new View(document.querySelector('canvas')!)
await document.fonts.load('600 24px "Manrope Variable"')
await document.fonts.load('500 48px "IBM Plex Mono"')
const key = location.search.slice(1)
const saved: CampaignLevel | undefined = /^(office|airport|tunnels)-[0-9]{2}$/.test(key)
  ? await (await fetch('/levels/'+key+'.json')).json() : undefined
const level = saved ?? levels.find((l) => l.id === key)!
await loadLightingBake(level, new AbortController().signal)
const k = saved ? renderCampaign(saved) : { office: buildOffice, airport: buildAirport, tunnels: buildTunnels }[level.id](level)
// A close-up can trip the copy-room sensor. Pin the requested power after
// the sensor runs, before finish() installs the panel material updates.
let previewPower = saved ? 1 : 0
if (level.id === 'office') k.motion.push(() => { k.switch.value = previewPower })
await k.finish()
const options = { quality: 'Hoch' as 'Hoch' | 'Sparsam' | 'Ultra', sound: false, footsteps: false, developer: false, sensitivity: 1, bob: 0, fov: 70, calm: true }
v.use(k, options)
let p = level.start
Object.assign(window, {
  preview: ([x, z, yaw, pitch, fov = 70, quality = 'Hoch', power = saved ? 1 : 0, crouch = 0]: [
    number,
    number,
    number,
    number,
    number,
    'Hoch' | 'Sparsam' | 'Ultra',
    number,
    number,
  ]) => {
    if (!clearAt([...level.walls, ...level.obstacles], x, z)) throw Error('Kamera liegt im Hindernis')
    p = pose(x, z, yaw, pitch)
    p.crouch = crouch
    previewPower = power
    v.configure({ ...options, quality, fov })
  },
  v,
})
function draw(t: number) {
  v.render(p, t)
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
