import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import type { Kit } from './kit'
import { paint } from './textures'

// The three dimensions match the inside of the sleeves and the tray-to-rim height.
function baggageSign() {
  const sign = paint(828, 330, (g) => {
    g.fillStyle = '#12273a'
    g.fillRect(0, 0, 828, 330)
    g.lineWidth = 11
    g.strokeStyle = '#ffc65a'
    g.beginPath()
    g.roundRect(81, 39, 43, 35, 7)
    g.stroke()
    g.fillStyle = '#ffc65a'
    g.fillRect(59, 152, 15, 20)
    g.fillRect(131, 152, 15, 20)
    g.beginPath()
    g.roundRect(42, 57, 121, 104, 13)
    g.fill()
    g.fillRect(0, 207, 828, 123)
    g.fillStyle = '#12273a'
    for (const x of [65, 130]) g.fillRect(x, 57, 10, 104)
    g.font = '800 83px "Manrope Variable"'
    g.textAlign = 'center'
    g.fillText('55 × 40 × 23 cm', 414, 299)
    g.textAlign = 'left'
    g.fillStyle = '#f0f5f7'
    g.font = '800 86px "Manrope Variable"'
    g.fillText('Handgepäck', 212, 102, 580)
    g.fillStyle = '#c1d8e6'
    g.font = '600 49px "Manrope Variable"'
    g.fillText('Cabin baggage', 215, 169)
  })
  sign.wrapS = sign.wrapT = ClampToEdgeWrapping
  return sign
}

// Most of the frame stands in the shade of the B6 wall. The polished tube
// still catches the bright apron through the glazing on its right.
export function sizerFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'SizerRubber') return
  mat.customProgramCacheKey = () => 'sizer-window'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 n = inverseTransformDirection(normal, viewMatrix);
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float apron = smoothstep(.1, .77, ray.x);
       float strip = 1. - smoothstep(.025, .32, abs(.64 * ray.x + .77 * ray.z));
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (.38 + .13 * n.y + .14 * n.x);
       reflectedLight.indirectSpecular += vColor.rgb * metalnessFactor * metalnessFactor *
         (vec3(.13,.21,.32) + vec3(1.9,1.3,.73) * apron + vec3(.87,1.,1.16) * strip);`
    )
  }
}

export function baggageSizer(k: Kit, x: number, z: number, yaw: number) {
  k.model('sizer', x, 0, z, yaw)
  // The backing is 150 mm behind the floor pivot. Keep the ink 2 mm in front.
  k.picture(baggageSign(), x - Math.sin(yaw) * 0.148, 1.24, z - Math.cos(yaw) * 0.148, 0.828, 0.33, yaw, 0.94)
}
