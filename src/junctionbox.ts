import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { paint } from './textures'

export function junctionboxFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'JunctionPrint') {
    // The triangular sticker and the small rating plate share an atlas.
    const map = paint(512, 512, (g) => {
      g.fillStyle = '#ffc832'
      g.fillRect(0, 0, 512, 410)
      g.strokeStyle = g.fillStyle = '#161918'
      g.lineWidth = 19
      g.lineJoin = 'round'
      g.beginPath()
      g.moveTo(256, 52)
      g.lineTo(450, 387)
      g.lineTo(62, 387)
      g.closePath()
      g.stroke()
      g.beginPath()
      g.moveTo(253, 159)
      g.lineTo(200, 294)
      g.lineTo(273, 264)
      g.lineTo(245, 330)
      g.lineTo(240, 306)
      g.lineTo(221, 365)
      g.lineTo(278, 325)
      g.lineTo(255, 330)
      g.lineTo(308, 220)
      g.lineTo(242, 245)
      g.lineTo(287, 159)
      g.fill()
      g.fillStyle = '#d1d0b9'
      g.fillRect(0, 410, 512, 102)
      g.fillStyle = '#202926'
      g.fillRect(26, 424, 119, 64)
      g.font = 'bold 41px "IBM Plex Mono", monospace'
      g.textBaseline = 'middle'
      g.fillText('400 V   IP 66', 162, 458)
      g.fillStyle = '#d1d0b9'
      g.fillText('K 16', 35, 458)
    })
    map.flipY = false
    map.wrapS = map.wrapT = ClampToEdgeWrapping
    mat.map = map
    mat.color.setScalar(1.45)
    return
  }
  if (mat.name !== 'JunctionZinc') return
  // Exposed, galvanised bends catch the warm reflected light. The box has
  // a dull grey-green powder coat, with the four bolt heads left bare.
  mat.customProgramCacheKey = () => 'junction-zinc'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vBox;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vBox = position;'
    )
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float coated = step(vBox.y, .1501) * step(vBox.z, .1352);
       float lip = smoothstep(.097,.109,vBox.z) * (1.-smoothstep(.119,.132,vBox.z));
       vec3 p = vBox * vec3(586.,317.,380.);
       float speck = dot(sin(p + sin(p.zxy*1.6 + p.yzx)), vec3(.33));
       float detail = 1. - smoothstep(.001,.006,length(fwidth(vBox)));
       float streak = sin(p.x + sin(p.x*3.1 + p.y*.03));
       float drip = max(0.,streak*.5 + speck*.5) * (1.-smoothstep(.0,.02,abs(abs(vBox.x)-.164)));
       float rim = min(.2-abs(vBox.x), .15-abs(vBox.y));
       float wear = 1.-smoothstep(.0,.016,rim);
       vec3 coat = mix(vec3(.48,.66,.64), vec3(.90,.73,.60), wear*(.39+.31*speck*detail));
       coat *= (1.-.21*lip) * (1.+detail*(.12*speck-.32*drip));
       diffuseColor.rgb *= mix(vec3(1.), coat, coated);`
    ).replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 n = inverseTransformDirection(normal, viewMatrix);
       vec3 fill = vec3(1.,.88,.75) * (.17 + .09 * n.y);
       reflectedLight.indirectDiffuse += diffuseColor.rgb * fill;
       reflectedLight.indirectSpecular += vColor.rgb * fill * (.28 - .19*coated);`
    )
  }
}
