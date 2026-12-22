import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { paint } from './textures'

// Shared opaque atlas. The spare margin also colours the plinth, rubber
// pads, tap collars and the well under the removable drip grate.
function trim() {
  return paint(512, 256, (g) => {
    g.fillStyle = '#354753'
    g.fillRect(0, 0, 512, 256)
    for (const [x, y, w, h, count] of [[8, 8, 232, 124, 9], [256, 8, 248, 86, 6]]) {
      g.fillStyle = '#e0e2dc'
      g.fillRect(x - 4, y - 4, w + 8, h + 8)
      for (let i = 0; i < count; i++) {
        const cy = y + ((i + 0.5) * h) / count
        g.fillStyle = '#ffffff'
        g.fillRect(x + 4, cy - 3, w - 8, 8)
        g.fillStyle = '#899399'
        g.fillRect(x + 4, cy - 3, w - 8, 6)
        g.fillStyle = '#293c4a'
        g.fillRect(x + 4, cy - 3, w - 8, 4)
      }
    }
    g.fillStyle = '#48707c'
    g.fillRect(4, 140, 242, 82)
    g.lineWidth = 3.5
    g.strokeStyle = '#e5f1ee'
    for (let i = 0; i < 3; i++) {
      g.beginPath()
      g.moveTo(24, 166 + i * 13)
      g.bezierCurveTo(45, 145 + i * 13, 61, 187 + i * 13, 84, 166 + i * 13)
      g.stroke()
    }
    g.fillStyle = '#e5f1ee'
    g.font = 'bold 35px Arial, sans-serif'
    g.fillText('18,9 L', 110, 193)
    for (const [i, color] of ['#b44432', '#2375a3'].entries()) {
      g.fillStyle = color
      g.fillRect(253 + i * 124, 108, 121, 58)
      g.fillRect(271 + i * 69, 180, 58, 56)
    }
    // Steam and ice crystals on the two mechanical paddles.
    g.lineWidth = 4
    g.lineCap = 'round'
    for (const x of [295, 314, 333]) {
      g.beginPath()
      g.moveTo(x, 153)
      g.bezierCurveTo(x + 11, 144, x - 11, 132, x, 121)
      g.stroke()
    }
    g.translate(438, 137)
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3)
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(0, -19)
      g.moveTo(-5, -16)
      g.lineTo(0, -11)
      g.lineTo(5, -16)
      g.stroke()
    }
  })
}

export function coolerFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'CoolerIvory') {
    mat.color.multiplyScalar(1.36)
    return
  }
  if (mat.name === 'CoolerTrim') {
    mat.map = trim()
    mat.map.flipY = false
    mat.map.wrapS = mat.map.wrapT = ClampToEdgeWrapping
    mat.color.setScalar(1.6)
    return
  }
  // The bottle writes normal opaque depth even in front of glazing. Trace
  // a shortened chord across its cylindrical section to see the back rim
  // of the water through the blue shell. Heights match the GLB anchors.
  mat.color.setScalar(1.55)
  mat.customProgramCacheKey = () => 'cooler-waterline'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vBottle, vBottleEye;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       mat4 dispenser = modelMatrix;
       #ifdef USE_INSTANCING
         dispenser *= instanceMatrix;
       #endif
       vBottle = position - vec3(0.,1.121,-.045);
       vBottleEye = transpose(mat3(dispenser)) *
         (cameraPosition - (dispenser * vec4(position,1.)).xyz);`
    )
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       vec3 eye = normalize(vBottleEye);
       float chord = clamp(1.5 * dot(vBottle.xz,eye.xz) / max(.3,dot(eye.xz,eye.xz)), 0.,.28);
       float front = vBottle.y;
       float back = front - chord * eye.y;
       float aa = clamp(fwidth(front),.00065,.007);
       float fill = 1. - smoothstep(-aa,aa,front);
       float surface = abs(fill - (1. - smoothstep(-aa,aa,back)));
       float rim = 1. - smoothstep(.0012,.0025+aa,abs(front));
       float farRim = 1. - smoothstep(.0007,.0015+aa,abs(back));
       vec3 plastic = mix(vec3(.30,.61,.80),vec3(.025,.20,.43),fill);
       plastic = mix(plastic,vec3(.07,.46,.66),surface);
       plastic += vec3(.39,.59,.65) * (rim + .34 * farRim);
       diffuseColor.rgb *= plastic;`
    ).replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 reflected = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       float edge = 1. - abs(dot(normal,normalize(vViewPosition)));
       float ceiling = smoothstep(.37,.84,reflected.y);
       float windowStrip = 1. - smoothstep(.04,.21,min(abs(reflected.x),abs(reflected.z)));
       reflectedLight.indirectSpecular += vColor.rgb * vec3(.54,.77,.94) *
         (.27*edge*edge + .18*ceiling + .14*windowStrip);`
    )
  }
}
