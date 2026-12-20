import { chromium } from 'playwright'
import { createServer } from 'vite'
import { PNG } from 'pngjs'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// The exact same level builders, kit, shaders and camera as in the application.
// This separate Vite entry never ships with the production game.
const server = await createServer({ server: { port: 5194, host: '127.0.0.1', hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
})
const p = await browser.newPage()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const office = [9.25, 18.42, 0.03, -0.08, 70]
const tunnel = [19.95, 30.28, 0, -0.055]
const light = [9, 17.35, 0, 0, 66, 'Sparsam']
const list = {
  office: {
    shredder: [7.76, 10.24, -0.371, -0.454, 37, 'Hoch', 0, 1],
    'shredder-copy': [7.8, 10.85, -0.422, -0.197, 49, 'Hoch', 0, 1],
    'shredder-panel': [8.02, 9.57, -0.372, -0.529, 31, 'Hoch', 0, 1],
    'shredder-top': [8.75, 10.8, 0.19, -0.499, 44],
    'shredder-low': [7.84, 10.25, -0.312, -0.435, 29, 'Sparsam', 0, 1],
    ceilingvent: [9.33, 19.5, 0.247, 0.91, 25],
    'ceilingvent-copy': [8.44, 12.21, -0.243, 0.411, 65],
    'ceilingvent-glint': [8.44, 10.22, -0.86, 1.044, 33],
    'ceilingvent-screen': [9.04, 18.75, 0, 1.35, 31],
    'ceilingvent-low': [2.94, 7.62, 0.601, 0.995, 35, 'Sparsam', 0, 1],
    phone: [17.68, 4.16, 2.515, -0.688, 19],
    'phone-wide': [17.68, 4.16, 2.515, -0.618, 48],
    'phone-dial': [5.45, 15.51, 3.141593, -0.795, 16],
    'phone-note': [5.25, 22.83, 3.396, -0.765, 17],
    'phone-low': [5.25, 22.83, 3.396, -0.25, 23, 'Sparsam', 0, 1],
    pinboard: [13.08, 10.79, 1.3, -0.08],
    'pinboard-hall': [14.43, 10.45, 1.570796, -0.045],
    'pinboard-print': [12.56, 10.94, 1.68, 0.22],
    'pinboard-edge': [12.62, 9.25, 2.51, -0.08],
    'pinboard-low': [13.67, 10.63, 1.570796, 0.27, 70, 'Sparsam', 0, 1],
    office,
    'office-2': [11.46, 21.5, 0.59, -0.11, 65],
    'office-low': [...office, 'Sparsam'],
    mug: [5.489, 19.301, -2.742, -0.223, 70, 'Hoch', 0, 1],
    'mug-top': [17.897, 4.133, 2.773, -0.714, 70],
    'mug-detail': [17.581, 4.154, 3.003, -0.237, 11, 'Hoch', 0, 1],
    'mug-rim': [17.518, 4.16, 3.09, -0.827, 11, 'Hoch'],
    'mug-low': [5.489, 19.301, -2.738, -0.225, 15, 'Sparsam', 0, 1],
    notepad: [11.604, 1.107, 2.843, -0.727, 70],
    'notepad-edge': [3.739, 15.439, -2.56, -0.28, 70, 'Hoch', 0, 1],
    'notepad-pen': [11.573, 1.128, 2.822, -0.782, 18, 'Hoch'],
    'notepad-page': [11.485, 1.128, 2.909, -0.26, 12, 'Hoch', 0, 1],
    'notepad-low': [11.573, 1.128, 2.822, -0.782, 20, 'Sparsam'],
    wallclock: [9.39, 15.92, 0.133, 0.255, 70, 'Hoch', 1],
    'wallclock-lintel': [9.22, 14.45, 0.16, 0.603, 70, 'Hoch', 1],
    'wallclock-face': [9.038, 14.973, 0.022, 0.523, 21, 'Hoch', 1],
    'wallclock-side': [9.698, 14.38, 0.528, 0.653, 19, 'Hoch', 1],
    'wallclock-low': [9.229, 14.873, 0.133, 0.547, 35, 'Sparsam', 1],
    sidedoor: [2.9, 10.81, 2.68, -0.16, 70],
    'sidedoor-east': [16, 11.265, -2.49, -0.19, 70],
    'sidedoor-handle': [3.538, 12.271, 2.007, 0.014, 59, 'Hoch', 0, 1],
    'sidedoor-vent': [2.949, 12.398, 2.436, 0.161, 51],
    'sidedoor-low': [18.871, 11.206, 2.515, -0.215, 67, 'Sparsam'],
    partition: [7.628, 17.756, 1.031, 0.127, 70, 'Hoch', 0, 1],
    'partition-aisle': [8.705, 22.64, 0.718, -0.162, 70],
    'partition-cap': [7.484, 17.382, 0.769, -0.454, 54],
    'partition-clamp': [7.607, 17.192, 1.127, -0.38, 57, 'Hoch', 0, 1],
    'partition-low': [7.628, 17.756, 1.031, 0.127, 70, 'Sparsam', 0, 1],
    workstation: [7.09, 15.46, 2.4, -0.54, 57],
    'workstation-crouch': [5.19, 0.97, -2.72, -0.09, 54, 'Hoch', 0, 1],
    plant: [8.36, 15.77, 0.583, -0.28, 56, 'Hoch', 1],
    'plant-b': [3.73, 9.43, -1.13, -0.41, 60],
    'plant-close': [8.32, 14.61, 0.948, -0.094, 58, 'Hoch', 1, 1],
    pedestal: [17.429, 3.496, -2.588, -0.406, 50, 'Hoch', 0, 1],
    'pedestal-pair': [7.101, 15.012, 2.718, -0.498, 57, 'Hoch', 0, 1],
    'pedestal-standing': [7.55, 14.6, 2.61, -0.6, 56],
    cabinet: [2.98, 6.7, 0.455, -0.159, 58],
    'cabinet-copy': [8.33, 11.86, -1.13, -0.2, 57],
    'city-rail': [1.19, 2.42, 1.87, -0.035, 58],
    'city-canal': [1.27, 8.52, 1.48, -0.08, 58],
    'city-towers': [1.24, 19.5, 1.6, 0.01, 64],
    'city-step': [1.24, 18.55, 1.6, 0.01, 64],
    'city-crouch': [1.24, 18.55, 1.6, 0.01, 64, 'Hoch', 0, 1],
    tray: [7.45, 8.92, -0.34, -0.24, 50],
    'tray-angle': [7.13, 9.12, -0.86, -0.157, 54, 'Hoch', 1],
    'tray-room': [7.95, 11.02, -0.146, 0, 56],
    'tray-crouch': [7.70, 8.99, -0.026, 0.46, 50, 'Hoch', 0, 1],
    'tray-low': [7.45, 8.92, -0.34, -0.24, 50, 'Sparsam'],
    copier: [10.25, 10.48, 0.5, -0.44, 53],
    'copier-display': [9.62, 9.646, 0.105, -0.745, 55],
    panel: [9.38, 18.05, 0.36, 0.995, 52],
    'panel-warm': [9.4, 12.42, 0.36, 0.904, 59],
    'light-off': [...light, 0],
    'light-on': [...light, 1],
    exit: [15.1, 3.55, -0.73, -0.129, 68],
    cover: [9.27, 20.54, 0.055, -0.05],
  },
  airport: {
    speaker: [12.17, 21.6, 1.06, 0.54, 28],
    'speaker-gate': [19.82, 23.5, 1.57, 0.44, 53],
    'speaker-front': [12.7, 20.2, 1.5708, 0.527, 25],
    'speaker-hatch': [11.55, 19.35, 1.61, 0.77, 18],
    'speaker-low': [12.69, 20.82, 1.359, 0.524, 25, 'Sparsam'],
    beacon: [29.42, 21.98, -2.085, -0.33, 30],
    'beacon-tower': [28.82, 23.04, -1.491, -0.045, 73],
    'beacon-lens': [29.35, 22.4, -1.732, 0.102, 31, 'Hoch', 0, 1],
    'beacon-row': [25, 14, -2.09, -0.096, 67],
    'beacon-low': [29.42, 21.98, -2.085, -0.33, 30, 'Sparsam'],
    chargebench: [28.62, 13.61, 2.526, -0.38, 44],
    'chargebench-front': [27.06, 13.43, 3.141593, -0.43, 44],
    'chargebench-panel': [27.44, 15.07, 2.737, -0.414, 25, 'Hoch', 0, 1],
    'chargebench-left': [26.24, 28.62, -2.552, -0.55, 33],
    'chargebench-low': [27.05, 14.97, -3.132, -0.47, 28, 'Sparsam', 0, 1],
    trailer: [28.77, 16.74, -2.083, -0.137, 21],
    'trailer-front': [28.82, 28.8, -1.065, -0.13, 21],
    'trailer-hitch': [28.82, 23.56, -1.55, -0.183, 7],
    'trailer-rear': [28.77, 16.74, -1.98, -0.144, 12],
    'trailer-low': [28.44, 25.5, -1.342, -0.108, 24, 'Sparsam', 0, 1],
    kiosk: [2.78, 16.76, 2.080796, -0.02],
    'kiosk-front': [4.25, 19, 1.570796, 0.02],
    'kiosk-lock': [0.84, 19, 1.570796, -0.81, 70, 'Hoch', 0, 1],
    'kiosk-print': [0.67, 20.23, 1.570796, 0.22],
    'kiosk-low': [4.25, 19, 1.570796, 0.02, 70, 'Sparsam'],
    tug: [28.44, 25.5, -1.49, -0.137, 70],
    'tug-apron': [28.82, 28.8, -1.09, -0.12, 70],
    'tug-front': [28.82, 28.8, -1.22, -0.13, 15],
    'tug-hitch': [28.77, 16.74, -2.24, -0.105, 13],
    'tug-low': [28.44, 25.5, -1.526, -0.14, 17, 'Sparsam'],
    lightstrip: [20.78, 34.82, -0.12, 0.6, 70],
    'lightstrip-window': [29.01, 19.65, 1.13, 0.75, 70],
    'lightstrip-detail': [25.45, 25.64, 0.12, 0.82, 18],
    'lightstrip-glass': [27.72, 26.79, -0.91, 0.5, 68],
    'lightstrip-low': [25.45, 25.64, 0.12, 0.82, 22, 'Sparsam'],
    sizer: [25.45, 11.99, -1.115, -0.162, 70],
    'sizer-window': [27.2, 12.95, -0.6, -0.085, 70, 'Hoch', 0, 1],
    'sizer-front': [27.83, 12.13, -0.522, -0.158, 58, 'Hoch', 0, 1],
    'sizer-tray': [28.03, 11.73, -0.478, -0.47, 56],
    'sizer-low': [27.68, 12.59, -0.49, -0.148, 64, 'Sparsam', 0, 1],
    pillar: [20.74, 22.72, -1.06, 0.27, 70],
    'pillar-base': [23.86, 28.27, -0.98, -0.21, 70, 'Hoch', 0, 1],
    'pillar-head': [23.01, 21.06, -1.02, 0.73, 70],
    'pillar-gate': [19.9, 36.98, 1.23, 0.131, 70],
    'pillar-low': [20.74, 22.72, -1.06, 0.27, 70, 'Sparsam'],
    'gateplate-b2': [19.27, 15.1, 1.07, 0.03, 70],
    'gateplate-aisle': [20.89, 17.92, 0.88, 0.095, 70],
    'gateplate-b3': [16.28, 25.02, 0.816, 0.591, 62],
    'gateplate-b4': [19.9, 36.98, 1.14, 0.01, 70],
    'gateplate-low': [18.35, 25.78, 1.012, 0.296, 68, 'Sparsam', 0, 1],
    cart: [27.24, 7.23, -2.02, -0.478, 50],
    'cart-crouch': [27.39, 7.06, -2.105, -0.208, 54, 'Hoch', 0, 1],
    'cart-bay': [25.26, 6.81, -1.92, -0.126, 57],
    counter: [20.31, 14.68, 0.46, -0.18, 54],
    'counter-front': [18.83, 15.16, 0.04, -0.109, 59],
    'counter-back': [18.66, 10.51, 2.26, -0.43, 69],
    departure: [5.09, 3.54, -0.417, 0.068, 53],
    'departure-b': [12.29, 25.64, -1.34, 0.1, 60],
    airport: [20.41, 33.44, -0.51, 0.015],
    tower: [28.42, 15.06, -1.195, 0.167, 50],
    'tower-step': [28.42, 16.01, -1.195, 0.167, 50],
    'tower-crouch': [28.42, 16.01, -1.195, 0.167, 50, 'Hoch', 0, 1],
    'tower-low': [27.41, 14.61, -1.09, 0.03, 68, 'Sparsam', 0, 1],
    apron: [28.51, 26.24, -1.65, -0.035, 60],
    'apron-detail': [29.37, 21.8, -1.32, -0.51, 65],
    'apron-wide': [28.53, 17.4, -1.21, 0.035, 65],
    'airport-2': [18.3, 20.46, -1.23, 0.025, 67],
    cover: [20.6, 34, -0.22, 0.02],
  },
  tunnels: {
    upperclamp: [7.882, 25.21, 4.07274, 0.77742, 25],
    'upperclamp-bend': [10.72, 16.772, -1.257, 0.69573, 26],
    'upperclamp-front': [8.582, 24.43, 3.179, 0.602, 25],
    'upperclamp-sign': [19.6, 29.37667, 0.83847, 0.30541, 52],
    'upperclamp-low': [9.418, 1.28, 0.55516, 0.64095, 26, 'Sparsam'],
    junctionbox: [19.16, 27.23, 1, 0.135, 55],
    'junctionbox-hall': [20.5, 26.24, 1.67, 0.08, 64],
    'junctionbox-detail': [18.81, 26.28, 1.89, -0.113, 44],
    'junctionbox-conduit': [18.75, 26.18, 1.77, 0.6, 43],
    'junctionbox-low': [19.4, 26.8, 1.32, 0.42, 55, 'Sparsam', 0, 1],
    grille: [19.42, 24.72, 1.75, 0.24, 56],
    'grille-hall': [20.95, 24.5, 1.67, 0.11, 60],
    'grille-detail': [18.83, 24.54, 1.95, 0.41, 60],
    'grille-warm': [14.48, 11.72, -0.25, 0.184, 58],
    'grille-low': [19.45, 25.25, 1.41, 0.56, 55, 'Sparsam', 0, 1],
    pipesleeve: [20.12, 13.9, 0, 1.38, 50],
    'pipesleeve-wide': [20.05, 15.2, 0, 0.68, 70],
    'pipesleeve-left': [20.1, 13.45, 1.52, 1.15, 50],
    'pipesleeve-end': [20, 31.52, 3.14, 1.31, 50],
    'pipesleeve-low': [20.1, 13.5, 1.38, 1.1, 70, 'Sparsam', 0, 1],
    condensate: [19.17, 25.9, -1.04, 0.7, 70],
    'condensate-hall': [19.17, 27.85, -0.37, 0.024, 70],
    'condensate-detail': [21.4, 25.42, 1.147, 0.777, 52],
    'condensate-valve': [21.3, 25.17, 0.668, 1.005, 36],
    'condensate-low': [19.39, 25.63, -0.962, 0.8, 49, 'Sparsam'],
    cornerguard: [19.11, 20.53, 2.38, -0.24, 70, 'Hoch', 0, 1],
    'cornerguard-shaft': [20.53, 24.79, -0.774, -0.24, 70, 'Hoch', 0, 1],
    'cornerguard-detail': [18.53, 20.84, 2.595, -0.289, 54, 'Hoch', 0, 1],
    'cornerguard-side': [21.44, 24.26, -0.46, -0.229, 50, 'Hoch', 0, 1],
    'cornerguard-low': [20.7, 20.33, 1.54, -0.04, 70, 'Sparsam'],
    pipeclamp: [18.85, 29, 0.65, -0.08, 70],
    'pipeclamp-control': [12.98, 10.84, 0.47, 0.3, 70, 'Hoch', 0, 1],
    'pipeclamp-detail': [18.59, 28.23, 1.34, 0.544, 50, 'Hoch', 0, 1],
    'pipeclamp-inlet': [14.36, 13.97, 0.5, 0.414, 57, 'Hoch', 0, 1],
    'pipeclamp-low': [23.12, 25.39, -2.14, 0.21, 61, 'Sparsam', 0, 1],
    hosereel: [13.25, 15.46, -0.32, 0.08, 70],
    'hosereel-turn': [12.76, 16.47, -0.02, 0.051, 70],
    'hosereel-detail': [13.38, 14.29, -0.579, 0.168, 58],
    'hosereel-nozzle': [14.56, 14.09, 0.348, 0.142, 55],
    'hosereel-low': [13.25, 15.46, -0.32, 0.08, 70, 'Sparsam'],
    traverse: [19.95, 30.28, 0, 0.37, 70],
    'traverse-shaft': [20.7, 23.18, 2.95, 0.57, 70],
    'traverse-detail': [21.1, 23.46, 2.77, 0.87, 54],
    'traverse-warm': [19.5, 29.89, -0.39, 0.855, 60],
    'traverse-low': [21.1, 23.46, 2.77, 0.87, 54, 'Sparsam'],
    shaft: [20.78, 23.76, -1.85, 0.142, 54],
    'shaft-detail': [22.97, 25.43, -2.14, 0.24, 58],
    'shaft-low': [20.78, 23.76, -1.85, 0.142, 54, 'Sparsam'],
    'shaft-room': [18.71, 25.36, -1.4, -0.28, 74],
    puddle: [18.88, 26.6, -0.91, -0.48, 58, 'Hoch', 0, 1],
    'puddle-close': [18.68, 25.48, -1.39, -0.47, 58, 'Hoch', 0, 1],
    'puddle-low': [18.88, 26.6, -0.91, -0.48, 58, 'Sparsam', 0, 1],
    'puddle-edge': [19.8, 28.28, -0.3, -0.49, 62],
    drain: [19.9, 27.72, -0.76, -0.702, 55, 'Hoch', 0, 1],
    'drain-puddle': [19.72, 29.24, -0.4, -0.396, 63],
    'drain-pump': [16.4, 19.05, 3.10, -0.575, 70, 'Hoch', 0, 1],
    'drain-aisle': [3.98, 20, 1.57, -0.2, 68, 'Hoch', 0, 1],
    'drain-low': [20.54, 28.35, -0.11, -0.62, 56, 'Sparsam', 0, 1],
    crate: [2.51, 29.24, 2.411, -0.43, 57],
    controller: [11.52, 11.25, 0.4, 0.16, 55],
    'controller-hall': [11.6, 12.42, 0.20, 0.07, 55],
    'crate-low': [2.37, 29.33, 2.431, -0.21, 57, 'Hoch', 0, 1],
    'crate-pump': [9.06, 9.28, -1.01, -0.36, 56],
    tunnels: tunnel,
    'tunnels-2': [18.75, 26.8, -0.74, -0.11],
    pump: [20.7, 20.33, 1.54, -0.04],
    aggregate: [17.94, 19.5, 2.4, -0.36, 64],
    'aggregate-fan': [19.25, 20.36, 1.82, -0.29, 53],
    valve: [16.4, 19.36, 2.89, -0.16],
    leuchte: [19.85, 7.44, -3.04, 0.115],
    cover: [19.9, 30.15, 0.055, -0.072, 81],
  },
}
// Track the red beacons on the roof antenna and the distant tower in
// three frames at the same yaw, pitch and field of view.
function beacon(image, x0, y0, x1, y1, channel = 'red') {
  // A weighted centroid is stable when multiple pixels share a bright core.
  let sx = 0, sy = 0, total = 0
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * image.width + x) * 4
      const r = image.data[i], g = image.data[i + 1], b = image.data[i + 2]
      // The dawn sky is orange, so require stronger red separation for the mast.
      const strength = {
        red: r - 0.65 * g - 0.35 * b - 45,
        mast: r - Math.max(g, b) - 74,
        blue: b + g - r - 225,
        white: (r + g + b) / 3 - 225,
      }[channel]
      const weight = Math.max(0, strength) ** 2
      sx += x * weight
      sy += y * weight
      total += weight
    }
  }
  assert(total > 0, 'Orientierungslicht fehlt bei ' + x0 + '/' + y0)
  return { x: Math.round(sx / total), y: Math.round(sy / total) }
}
try {
  await mkdir('docs', { recursive: true })
  const lights = []
  const city = {}, airfield = {}
  for (const [id, views] of Object.entries(list)) {
    await p.setViewportSize({ width: 1600, height: 900 })
    await p.goto(server.resolvedUrls.local[0] + 'tools/scene.html?' + id)
    await p.waitForFunction(() => window.v?.stats().frame > 4)
    for (const [name, pose] of Object.entries(views)) {
      const cover = name === 'cover'
      if (cover) await p.setViewportSize({ width: 1060, height: 1440 })
      await p.evaluate(({ pose, name }) => {
        window.preview(pose)
        // Freeze the water clock at a reproducible point in the sound loop.
        const times = { condensate: 5.18, 'condensate-hall': 0.4, 'condensate-detail': 5.25,
          'condensate-valve': 3.36, 'condensate-low': 5.18 }
        window.v.world.elapsed.value = times[name] ?? (name.startsWith('puddle') || name === 'shaft-room' ? 0.84 : 0)
      }, { pose, name })
      await p.waitForTimeout(330)
      const png = await p.screenshot()
      const image = PNG.sync.read(png)
      assert(png.length > 120000, 'Leeres Bild ' + name)
      if (name.startsWith('light-')) lights.push(image)
      if (name === 'puddle' || name === 'puddle-low') {
        // At fixed eye position the cached scene reflection should stay intact
        // while rings disturb the floor. Isolate the water from airborne dust.
        await p.evaluate(() => {
          const scene = window.v.world.scene
          window.dust = scene.children.find(o => o.isPoints)
          scene.remove(window.dust)
        })
        await p.waitForTimeout(140)
        const ripple = PNG.sync.read(await p.screenshot())
        await p.evaluate(() => { window.v.world.elapsed.value = 0 })
        await p.waitForTimeout(140)
        const still = PNG.sync.read(await p.screenshot())
        let water = 0, wall = 0
        for (let y = 0; y < image.height; y++)
          for (let x = 0; x < image.width; x++) {
            const i = (y * image.width + x) * 4
            if (Math.abs(ripple.data[i + 2] - still.data[i + 2]) < 12) continue
            if (y > 340 && y < 720 && x > 450 && x < 930) water++
            if (y < 170) wall++
          }
        console.log(name, { water, wall })
        assert(water > 300 && wall < 10)
        await p.evaluate(() => {
          window.v.world.scene.add(window.dust)
          window.v.world.elapsed.value = 0.84
        })
        await p.waitForTimeout(140)
      }
      if (['city-towers', 'city-step', 'city-crouch'].includes(name)) {
        city[name] = {
          tower: beacon(image, 837, 180, 878, 221),
          antenna: beacon(image, 982, 339, 1107, 426),
        }
      }
      if (['tower', 'tower-step', 'tower-crouch'].includes(name)) {
        // Locate the actual instance, then check for the red light in the
        // rendered image. A covered beacon must fail even with a valid mesh.
        const [x, y] = await p.evaluate(() => {
          const { world, camera } = window.v
          const beacon = world.scene.children.find((o) => o.material?.name === 'TowerLight')
          const matrix = beacon.matrixWorld.clone()
          beacon.getMatrixAt(0, matrix)
          const pos = beacon.geometry.boundingSphere.center.clone().applyMatrix4(matrix).project(camera)
          return [Math.round(innerWidth * (1 + pos.x) / 2), Math.round(innerHeight * (1 - pos.y) / 2)]
        })
        assert(x > 16 && x < image.width - 16 && y > 16 && y < image.height - 16)
        const mast = beacon(image, x - 16, y - 16, x + 16, y + 16, 'mast')
        assert(Math.hypot(mast.x - x, mast.y - y) < 3)
        airfield[name] = {
          mast,
          inset: beacon(image, 1167, 719, 1320, 823, 'blue'),
          floodlight: beacon(image, 1164, 521, 1214, 546, 'white'),
        }
        console.log(name, airfield[name])
      }
      const path = cover ? 'public/' + id + '.jpg' : 'docs/' + name + '.jpg'
      const output = await p.screenshot({ type: 'jpeg', quality: cover ? 90 : 93 })
      assert(output.length > 35000, 'Leeres Bild ' + name)
      await writeFile(path, output)
      console.log(path, output.length)
    }
  }
  const start = city['city-towers'], step = city['city-step'], crouch = city['city-crouch']
  const shift = (key) => ({ side: start[key].x - step[key].x, down: step[key].y - crouch[key].y })
  const tower = shift('tower'), antenna = shift('antenna')
  assert(tower.side > 0 && tower.down > 0)
  assert(antenna.side > 4 * tower.side && antenna.down > 4 * tower.down)
  await writeFile('docs/parallax.json', JSON.stringify({ city, tower, antenna }, null, 2) + '\n')
  // With the tower across the apron, the projected motion has three
  // distinct depths. The near light must move fastest and the distant
  // floodlight must move slowest in both directions.
  const a = airfield.tower, b = airfield['tower-step'], c = airfield['tower-crouch']
  const movement = (key) => ({ side: a[key].x - b[key].x, down: b[key].y - c[key].y })
  const mast = movement('mast'), inset = movement('inset'), floodlight = movement('floodlight')
  console.log({ mast, inset, floodlight })
  assert(floodlight.side > 0 && floodlight.down > 0)
  for (const direction of ['side', 'down']) {
    assert(inset[direction] > 4 * mast[direction])
    assert(mast[direction] > 2 * floodlight[direction])
  }
  // The beacon is now roughly 45 m away in the forward camera direction.
  assert(Math.abs(mast.side - 17) <= 2 && Math.abs(mast.down - 10) <= 2)
  await writeFile('docs/airfield.json', JSON.stringify({ airfield, mast, inset, floodlight }, null, 2) + '\n')
  function delta(x, y, w, h) {
    const [a, b] = lights
    let sum = 0,
      maximum = 0
    for (let i = y; i < y + h; i++)
      for (let j = x; j < x + w; j++)
        for (let c = 0; c < 3; c++) {
          const index = (i * a.width + j) * 4 + c
          const d = Math.abs(a.data[index] - b.data[index])
          sum += d
          maximum = Math.max(maximum, d)
        }
    return { x, y, w, h, mean: sum / (w * h * 3), maximum }
  }
  const visible = delta(1020, 345, 265, 215)
  const shielded = delta(741, 376, 118, 144)
  console.log({ visible, shielded })
  assert(visible.mean > 4)
  assert(shielded.maximum < 3)
  await writeFile('docs/light.json', JSON.stringify({ visible, shielded }, null, 2) + '\n')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
