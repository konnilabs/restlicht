import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { random } from './levels'
import { paint } from './textures'

// Shared atlas for the recessed viewing pane, rating plate and top legends.
// The switch itself is raised geometry and remains in the middle (off) position.
export function shredderFinish(mat: MeshStandardMaterial) {
  if (mat.name !== 'ShredderPrint') {
    mat.color.multiplyScalar(mat.name === 'ShredderCarbon' ? 1.86 : 1.38)
    if (mat.name === 'ShredderIvory') {
      // The room lighting lacks a shadow map. Attenuate the panel light
      // progressively on the 34 mm slope leading down into the feed.
      mat.customProgramCacheKey = () => 'shredder-throat'
      mat.onBeforeCompile = (shader) => {
        const varying = 'varying float vGuideHeight;\n'
        shader.vertexShader = varying + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n vGuideHeight = position.y;'
        )
        shader.fragmentShader = varying + shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           if (vGuideHeight > .64)
             diffuseColor.rgb *= .012 + .988 * smoothstep(.656, .677, vGuideHeight);`
        )
      }
    }
    return
  }
  mat.map = paint(1024, 512, (g) => {
    const ink = '#23303c', ivory = '#e6e9e2', amber = '#e7aa3f'
    g.fillStyle = ink
    g.fillRect(0, 0, 1024, 512)
    function text(value: string, x: number, y: number, px: number, color = ivory) {
      g.font = 'bold ' + px + 'px sans-serif'
      g.fillStyle = color
      g.fillText(value, x, y)
    }
    function circle(x: number, y: number, radius: number, color: string) {
      g.fillStyle = color
      g.beginPath()
      g.arc(x, y, radius, 0, 2 * Math.PI)
      g.fill()
    }
    g.textBaseline = 'middle'
    g.textAlign = 'center'

    // Partially filled bin behind smoked plastic.
    g.save()
    g.beginPath()
    g.rect(0, 0, 213, 512)
    g.clip()
    g.fillStyle = '#0c1820'
    g.fillRect(0, 0, 213, 512)
    const rand = random(4108)
    for (let i = 0; i < 245; i++) {
      const x = rand() * 213
      g.save()
      g.translate(x, 355 + 168 * rand() - 0.22 * Math.abs(x - 64))
      g.rotate((rand() - 0.5) * 2.8)
      g.fillStyle = ['#b2bfc7', '#869baf', '#e3e7dd', '#7099af'][i % 4]
      g.fillRect(-21, -3, 21 + rand() * 44, 5 + rand() * 5)
      g.restore()
    }
    const glass = g.createLinearGradient(-18, 30, 246, 478)
    glass.addColorStop(0, '#142935a0')
    glass.addColorStop(0.28, '#93becd73')
    glass.addColorStop(0.29, '#47748168')
    glass.addColorStop(0.67, '#40596540')
    glass.addColorStop(1, '#05111b98')
    g.fillStyle = glass
    g.fillRect(0, 0, 213, 512)
    g.fillStyle = '#adccd2'
    for (let i = 0; i < 9; i++) {
      g.fillRect(12, 72 + 46 * i, i % 2 ? 19 : 34, 4)
    }
    text('MAX', 81, 74, 20, '#ecc37e')
    g.restore()

    // Pictograms, rating and unlit indicator lenses in the operator strip.
    g.fillStyle = '#3e4c57'
    g.fillRect(217, 0, 807, 148)
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = ivory
      g.lineWidth = 3
      g.strokeRect(258 + i * 6, 43 - i * 6, 40, 58)
    }
    text('12', 354, 72, 52)
    text('A4', 411, 61, 23)
    text('80 g', 413, 87, 18)
    g.fillStyle = amber
    g.beginPath()
    g.moveTo(522, 30)
    g.lineTo(566, 104)
    g.lineTo(478, 104)
    g.fill()
    text('!', 522, 79, 48, ink)
    for (const x of [605, 646]) {
      circle(x, 73, 15, '#1b252c')
      circle(x, 73, 11, x === 605 ? '#214946' : '#582d29')
      circle(x - 3, 69, 3, '#839395')
    }
    const slider = 224 + 784 * (0.5 + 93 / 327)
    g.fillStyle = '#0c161b'
    g.fillRect(slider - 96, 47, 192, 56)
    text('R', slider - 66, 75, 29)
    text('0', slider, 28, 27, amber)
    text('I', slider + 66, 75, 29)
    // Registration marks point at the actual opening.
    g.fillStyle = '#34414b'
    g.fillRect(217, 148, 807, 62)
    for (const x of [266, 608, 950]) {
      g.fillStyle = x === 608 ? amber : ivory
      g.beginPath()
      g.moveTo(x, 161)
      g.lineTo(x + 21, 197)
      g.lineTo(x - 21, 197)
      g.fill()
    }
    g.fillStyle = '#244256'
    g.fillRect(217, 211, 480, 160)
    g.fillStyle = amber
    g.fillRect(246, 238, 9, 94)
    text('S 12', 350, 286, 67)
    text('CROSS CUT', 539, 267, 30)
    text('4 × 34 mm', 539, 307, 24, '#bfd4db')
  })
  mat.map.flipY = false
  mat.map.wrapS = mat.map.wrapT = ClampToEdgeWrapping
  mat.color.setScalar(1.64)
  // The pane shares an atlas with the matte console. Only its strip catches
  // cool room reflections at grazing angles. All control LEDs stay dark.
  mat.customProgramCacheKey = () => 'shredder-smoked-glass'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       if (vMapUv.x < .207) {
         float f = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
         reflectedLight.indirectDiffuse += diffuseColor.rgb * .24;
         reflectedLight.indirectSpecular += vec3(.026,.046,.066) * (.38 + 2. * f * f);
       }`
    )
  }
}
