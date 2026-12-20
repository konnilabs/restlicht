import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { paint } from './textures'

// A single atlas for the enamel fascia, the clipped hours sign and the shutter switch.
// UV rectangles live on the model, so rotating the shop also rotates every inscription.
export function kioskFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'KioskAlloy') {
    // Let the horizontal folds pick up a soft ceiling reflection. Brush marks
    // belong to the rolled aluminium and fade before they can alias in motion.
    mat.customProgramCacheKey = () => 'kiosk-aluminium'
    mat.onBeforeCompile = (shader) => {
      const varying = 'varying vec3 vShutter;\n'
      shader.vertexShader = varying + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vShutter = position;'
      )
      shader.fragmentShader = varying + shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
        float brush = fract(sin(dot(floor(vShutter.xy * vec2(3.,480.)), vec2(2.315,7.757))) * 543.18);
        float nearView = 1. - smoothstep(.0007,.0021,fwidth(vShutter.y));
        float recess = 1. - .33 * smoothstep(2.10,2.25,abs(vShutter.x));
        reflectedLight.indirectDiffuse *= 1. + (brush - .5) * .17 * nearView;
        reflectedLight.indirectSpecular += vColor.rgb * vec3(.064,.091,.13)
            * recess * (.18 + .82 * smoothstep(-.28,.56,ray.y));`
      )
    }
  }
  if (mat.name !== 'KioskPrint') return
  const map = paint(2048, 384, (g) => {
    const ink = '#112939'
    const cream = '#fff6db'
    const amber = '#e8a654'
    g.fillStyle = ink
    g.fillRect(0, 0, 2048, 384)

    g.textAlign = 'center'
    g.font = '700 116px "Manrope Variable"'
    g.fillStyle = cream
    g.fillText('P R E S S E', 750, 148, 576)
    g.fillText('N E W S', 1350, 148, 430)
    g.fillStyle = amber
    g.beginPath()
    g.moveTo(1060, 162)
    g.lineTo(1105, 48)
    g.lineTo(1122, 48)
    g.lineTo(1077, 162)
    g.fill()
    for (const x of [72, 1684]) {
      g.fillRect(x, 101, 292, 7)
      g.fillRect(x, 116, 292, 2)
    }

    // The closed notice is printed on an ivory plate hung on the shutter.
    g.fillStyle = cream
    g.fillRect(12, 214, 600, 166)
    g.fillStyle = ink
    g.font = '800 56px "Manrope Variable"'
    g.fillText('GESCHLOSSEN', 312, 292)
    g.font = '600 35px "Manrope Variable"'
    g.fillText('C L O S E D', 312, 344)
    g.fillStyle = amber
    g.fillRect(16, 222, 592, 9)
    g.fillStyle = cream
    g.font = '600 27px "Manrope Variable"'
    g.fillText('▲  0  ▼', 736, 279)
    g.font = '500 18px "IBM Plex Mono"'
    g.fillText('SCHALTER', 736, 362)
  })
  map.flipY = false
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  mat.map = map
  mat.emissiveMap = map
  mat.emissive.setScalar(0.26)
}
